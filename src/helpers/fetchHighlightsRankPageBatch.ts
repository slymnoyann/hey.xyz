import type { ApolloClient } from "@apollo/client";
import { dedupeById } from "@/helpers/dedupeById";
import {
  getHighlightsRankPostTimestampMs,
  type HighlightsRankPost
} from "@/helpers/highlightsRankPosts";
import {
  PostsHighlightsRankOnlyDocument,
  type PostsHighlightsRankOnlyQuery,
  type PostsRequest
} from "@/indexer/generated";

interface FetchHighlightsRankPageBatchOptions {
  newerThanTimestampMs?: number;
  onPage?: (
    pagePosts: HighlightsRankPost[],
    mergedPosts: HighlightsRankPost[]
  ) => void;
  /** Continue a scan that already painted the first page. */
  startCursor?: string;
}

export interface HighlightsRankPageBatch {
  nextCursor: string | null;
  posts: HighlightsRankPost[];
}

export const fetchHighlightsRankPageBatch = async (
  client: ApolloClient<object>,
  request: PostsRequest,
  pageCount: number,
  options: FetchHighlightsRankPageBatchOptions = {}
): Promise<HighlightsRankPageBatch> => {
  if (pageCount <= 0) {
    return { nextCursor: null, posts: [] };
  }

  const { newerThanTimestampMs, onPage, startCursor } = options;
  const merged: HighlightsRankPost[] = [];
  let cursor: string | undefined = startCursor;
  let nextCursor: string | null = null;

  for (let page = 0; page < pageCount; page++) {
    const { data } = await client.query<PostsHighlightsRankOnlyQuery>({
      fetchPolicy: cursor ? "network-only" : "cache-first",
      query: PostsHighlightsRankOnlyDocument,
      variables: {
        request: cursor ? { ...request, cursor } : request
      }
    });

    const rawItems = data?.posts?.items ?? [];
    const pagePosts: HighlightsRankPost[] = [];

    for (const item of rawItems) {
      if (item?.__typename !== "Post") {
        continue;
      }

      pagePosts.push(item as HighlightsRankPost);
    }

    if (newerThanTimestampMs === undefined) {
      merged.push(...pagePosts);
      onPage?.(pagePosts, merged);
    } else {
      let sawOlderThanWindow = false;
      const inWindowPagePosts: HighlightsRankPost[] = [];

      for (const item of pagePosts) {
        if (getHighlightsRankPostTimestampMs(item) >= newerThanTimestampMs) {
          inWindowPagePosts.push(item);
          merged.push(item);
          continue;
        }

        sawOlderThanWindow = true;
      }

      onPage?.(inWindowPagePosts, merged);

      if (sawOlderThanWindow) {
        nextCursor = null;
        break;
      }
    }

    const next = data?.posts?.pageInfo?.next;
    if (!next || pagePosts.length === 0) {
      nextCursor = null;
      break;
    }

    nextCursor = next;
    cursor = next;
  }

  return { nextCursor, posts: dedupeById(merged) };
};
