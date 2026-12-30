import type { ApolloCache } from "@apollo/client";
import type { PostsRequest } from "@/indexer/generated";

/**
 * Drop the cached paginated `posts` list for this request so the next
 * cursor-less network write always replaces (no preserve/merge stale order).
 */
export const evictPostsListForRequest = (
  cache: ApolloCache<unknown>,
  request: PostsRequest
): void => {
  cache.evict({
    args: { request },
    fieldName: "posts",
    id: "ROOT_QUERY"
  });
  cache.gc();
};
