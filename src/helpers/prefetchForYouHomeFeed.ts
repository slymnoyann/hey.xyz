import type { ApolloClient } from "@apollo/client";
import {
  buildForYouFeedPostsRequest,
  chunkFeedAddresses
} from "@/helpers/buildForYouFeedPostsRequest";
import { feedPostsDocument } from "@/helpers/feedQueryDocuments";
import { preloadHomeAllPostsChunk } from "@/helpers/prefetchGuestHomeFeed";
import {
  type GroupFragment,
  GroupsDocument,
  GroupsOrderBy,
  type GroupsQuery,
  type GroupsRequest,
  PageSize
} from "@/indexer/generated";

const warmedAccountKeys = new Set<string>();

const buildJoinedGroupsRequest = (accountAddress: string): GroupsRequest => ({
  filter: { member: accountAddress },
  orderBy: GroupsOrderBy.LatestFirst,
  pageSize: PageSize.Ten
});

const extractFeedAddresses = (
  items: readonly GroupFragment[] | null | undefined
): string[] => {
  if (!items?.length) {
    return [];
  }

  const addresses: string[] = [];
  const seen = new Set<string>();

  for (const group of items) {
    const feed = group.feed?.address?.toLowerCase();
    if (!feed || seen.has(feed)) {
      continue;
    }

    seen.add(feed);
    addresses.push(feed);
  }

  return addresses;
};

const readCachedFeedAddresses = (
  client: ApolloClient<object>,
  accountAddress: string
): string[] | null => {
  try {
    const cached = client.readQuery<GroupsQuery>({
      query: GroupsDocument,
      variables: { request: buildJoinedGroupsRequest(accountAddress) }
    });
    const addresses = extractFeedAddresses(
      cached?.groups?.items as GroupFragment[] | undefined
    );
    return addresses.length > 0 ? addresses : null;
  } catch {
    return null;
  }
};

const prefetchJoinedGroups = (
  client: ApolloClient<object>,
  accountAddress: string
) =>
  client.query<GroupsQuery>({
    fetchPolicy: "cache-first",
    query: GroupsDocument,
    variables: { request: buildJoinedGroupsRequest(accountAddress) }
  });

const prefetchForYouPosts = (
  client: ApolloClient<object>,
  feedAddresses: readonly string[]
) => {
  if (feedAddresses.length === 0) {
    return Promise.resolve([]);
  }

  // Lens caps PostsFilter.feeds at 50 — warm each batch page independently.
  return Promise.all(
    chunkFeedAddresses(feedAddresses).map((feeds) =>
      client.query({
        fetchPolicy: "cache-first",
        query: feedPostsDocument,
        variables: { request: buildForYouFeedPostsRequest(feeds) }
      })
    )
  );
};

/**
 * Prefetch For You GraphQL. When joined-group feed addresses are already
 * cached, groups refresh and posts run in parallel; otherwise groups page 1
 * resolves first, then posts.
 */
const prefetchForYouHomeFeedQueries = async (
  client: ApolloClient<object>,
  accountAddress: string
): Promise<void> => {
  const cachedAddresses = readCachedFeedAddresses(client, accountAddress);

  if (cachedAddresses) {
    await Promise.all([
      prefetchJoinedGroups(client, accountAddress).then((result) => {
        const nextAddresses = extractFeedAddresses(
          result.data?.groups?.items as GroupFragment[] | undefined
        );
        if (nextAddresses.length === 0) {
          return null;
        }

        const cachedKey = cachedAddresses.join(",");
        const nextKey = nextAddresses.join(",");
        if (cachedKey === nextKey) {
          return null;
        }

        return prefetchForYouPosts(client, nextAddresses);
      }),
      prefetchForYouPosts(client, cachedAddresses)
    ]);
    return;
  }

  const groupsResult = await prefetchJoinedGroups(client, accountAddress);
  const feedAddresses = extractFeedAddresses(
    groupsResult.data?.groups?.items as GroupFragment[] | undefined
  );
  await prefetchForYouPosts(client, feedAddresses);
};

/** Warm For You tab JS + GraphQL immediately on the logged-in home path. */
export const warmForYouHomeFeedColdPath = (
  client: ApolloClient<object>,
  accountAddress: string | null | undefined
): void => {
  if (!accountAddress) {
    return;
  }

  const accountKey = accountAddress.toLowerCase();
  if (warmedAccountKeys.has(accountKey)) {
    return;
  }

  warmedAccountKeys.add(accountKey);
  void preloadHomeAllPostsChunk();
  void prefetchForYouHomeFeedQueries(client, accountAddress).catch(() => {
    warmedAccountKeys.delete(accountKey);
  });
};
