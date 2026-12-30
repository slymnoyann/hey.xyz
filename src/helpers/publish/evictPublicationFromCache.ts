import type { ApolloCache } from "@apollo/client";

/** Drop a chain-confirmed publication the indexer rejected. */
export const evictPublicationFromCache = (
  cache: ApolloCache<unknown>,
  postId: string
): void => {
  for (const __typename of ["Post", "Repost"] as const) {
    const cacheId = cache.identify({ __typename, id: postId });

    if (cacheId) {
      cache.evict({ id: cacheId });
    }
  }

  cache.gc();
};
