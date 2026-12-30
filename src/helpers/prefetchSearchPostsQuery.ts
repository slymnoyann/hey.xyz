import type { ApolloClient } from "@apollo/client";
import { HEY_ONLY_APPS_POST_FILTER } from "@/data/constants";
import {
  normalizeHashtagToken,
  resolveSearchTopicToken
} from "@/helpers/extractHashtagsFromContent";
import { feedPostsDocument } from "@/helpers/feedQueryDocuments";
import {
  isLensSearchQueryLongEnough,
  normalizeAccountSearchQuery,
  normalizeSearchQuery
} from "@/helpers/normalizeSearchQuery";
import {
  AccountsDocument,
  AccountsOrderBy,
  type AccountsRequest,
  GroupsDocument,
  GroupsOrderBy,
  type GroupsRequest,
  PageSize,
  type PostsRequest,
  PostType
} from "@/indexer/generated";

const prefetchedSearchKeys = new Set<string>();

const rememberPrefetch = (key: string, run: () => Promise<unknown>): void => {
  if (prefetchedSearchKeys.has(key)) {
    return;
  }

  prefetchedSearchKeys.add(key);

  void run().catch(() => {
    prefetchedSearchKeys.delete(key);
  });
};

/**
 * Lens hands post search text to Postgres `to_tsquery` as written, so its
 * operators break the query: `<b>`, `a & b`, `abc)` and `!!!` came back as
 * "Server error - PgError … syntax error in tsquery" (shown raw on the page),
 * and a `:` held the request until a 504. They carry no meaning in a search
 * box, so they become spaces.
 */
const TSQUERY_OPERATORS = /[<>&|!():*\\]/g;

export const toLensFullTextQuery = (query: string): string =>
  normalizeSearchQuery(query.replace(TSQUERY_OPERATORS, " "));

export const buildSearchPostsRequest = (
  rawQuery: string
): PostsRequest | null => {
  const normalizedQuery = normalizeSearchQuery(rawQuery);
  const topicToken = resolveSearchTopicToken(normalizedQuery);
  const searchQuery = toLensFullTextQuery(topicToken ?? normalizedQuery);

  if (!isLensSearchQueryLongEnough(searchQuery)) {
    return null;
  }

  return {
    filter: {
      ...HEY_ONLY_APPS_POST_FILTER,
      postTypes: [PostType.Root, PostType.Quote],
      searchQuery
    },
    pageSize: PageSize.Ten
  };
};

/**
 * Fast companion to the full-text post search: posts tagged with the word.
 *
 * Lens full-text search on a common word measured 8–60s (and "ethereum" ran
 * into Lens's 60s limit and failed), while the same word as a `metadata.tags`
 * filter answered in under a second. A single-word query (or a `#hashtag`)
 * asks both; the tag results paint at once and the full-text results replace
 * them when they arrive. Multi-word or non-tag text gets no tag request.
 */
export const buildSearchPostsTagRequest = (
  rawQuery: string
): PostsRequest | null => {
  const normalizedQuery = normalizeSearchQuery(rawQuery);

  if (/\s/.test(normalizedQuery) || normalizedQuery.startsWith("$")) {
    return null;
  }

  const tag = normalizeHashtagToken(normalizedQuery);

  if (!tag || !isLensSearchQueryLongEnough(tag)) {
    return null;
  }

  return {
    filter: {
      ...HEY_ONLY_APPS_POST_FILTER,
      metadata: { tags: { oneOf: [tag] } },
      postTypes: [PostType.Root, PostType.Quote]
    },
    pageSize: PageSize.Ten
  };
};

export const buildSearchAccountsRequest = (
  rawQuery: string
): AccountsRequest | null => {
  const localNameQuery = normalizeAccountSearchQuery(rawQuery);

  if (!localNameQuery) {
    return null;
  }

  return {
    filter: { searchBy: { localNameQuery } },
    orderBy: AccountsOrderBy.BestMatch,
    pageSize: PageSize.Ten
  };
};

export const buildSearchGroupsRequest = (
  rawQuery: string
): GroupsRequest | null => {
  const searchQuery = normalizeSearchQuery(rawQuery);

  if (!isLensSearchQueryLongEnough(searchQuery)) {
    return null;
  }

  return {
    filter: { searchQuery },
    orderBy: GroupsOrderBy.LatestFirst,
    pageSize: PageSize.Ten
  };
};

/** Warm Apollo cache for search posts (hashtag hover and free-text). */
export const prefetchSearchPostsQuery = (
  client: ApolloClient<object>,
  rawQuery: string
): void => {
  const request = buildSearchPostsRequest(rawQuery);

  if (!request) {
    return;
  }

  const searchQuery = request.filter?.searchQuery;

  if (typeof searchQuery !== "string" || !searchQuery.length) {
    return;
  }

  const tagRequest = buildSearchPostsTagRequest(rawQuery);

  if (tagRequest) {
    rememberPrefetch(`posts-tag:${searchQuery}`, () =>
      client.query({
        fetchPolicy: "cache-first",
        query: feedPostsDocument,
        variables: { request: tagRequest }
      })
    );
  }

  rememberPrefetch(`posts:${searchQuery}`, () =>
    client.query({
      fetchPolicy: "cache-first",
      query: feedPostsDocument,
      variables: { request }
    })
  );
};

export const prefetchSearchAccountsQuery = (
  client: ApolloClient<object>,
  rawQuery: string
): void => {
  const request = buildSearchAccountsRequest(rawQuery);

  if (!request) {
    return;
  }

  const localNameQuery = request.filter?.searchBy?.localNameQuery;

  if (typeof localNameQuery !== "string" || !localNameQuery.length) {
    return;
  }

  rememberPrefetch(`accounts:${localNameQuery}`, () =>
    client.query({
      fetchPolicy: "cache-first",
      query: AccountsDocument,
      variables: { request }
    })
  );
};

export const prefetchSearchGroupsQuery = (
  client: ApolloClient<object>,
  rawQuery: string
): void => {
  const request = buildSearchGroupsRequest(rawQuery);

  if (!request) {
    return;
  }

  const searchQuery = request.filter?.searchQuery;

  if (typeof searchQuery !== "string" || !searchQuery.length) {
    return;
  }

  rememberPrefetch(`groups:${searchQuery}`, () =>
    client.query({
      fetchPolicy: "cache-first",
      query: GroupsDocument,
      variables: { request }
    })
  );
};

interface PrefetchSearchResultsOptions {
  includePosts?: boolean;
}

/** Warm accounts, groups, and posts caches for a typed search query. */
export const prefetchSearchResults = (
  client: ApolloClient<object>,
  rawQuery: string,
  options?: PrefetchSearchResultsOptions
): void => {
  prefetchSearchAccountsQuery(client, rawQuery);
  prefetchSearchGroupsQuery(client, rawQuery);

  if (options?.includePosts === false) {
    return;
  }

  prefetchSearchPostsQuery(client, rawQuery);
};
