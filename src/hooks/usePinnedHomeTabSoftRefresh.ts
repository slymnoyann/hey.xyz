import type { ApolloClient } from "@apollo/client";
import { useEffect, useRef } from "react";
import { refetchFeedPostActionStats } from "@/helpers/refetchFeedPostActionStats";
import { HOME_FEED_SOFT_REFRESH_SPINNER_TIMEOUT_MS } from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import {
  setPinnedHomeTabIsRefreshing,
  usePinnedHomeTabRefreshStore
} from "@/store/non-persisted/home/usePinnedHomeTabRefreshStore";

interface PinnedHomeTabSoftRefreshOptions {
  apolloClient?: ApolloClient<object>;
  /** Post IDs whose action stats should refresh after the feed refetch. */
  getPostIds?: () => readonly string[];
}

const usePinnedHomeTabSoftRefresh = (
  cacheKey: string | null | undefined,
  refetch: () => Promise<unknown> | unknown,
  options?: PinnedHomeTabSoftRefreshOptions
): number => {
  const { epochByKey, isRefreshingByKey } = usePinnedHomeTabRefreshStore();
  const normalizedKey = cacheKey?.toLowerCase() ?? "";
  const epoch = normalizedKey ? (epochByKey[normalizedKey] ?? 0) : 0;
  const keyIsRefreshing = Boolean(
    normalizedKey && isRefreshingByKey[normalizedKey]
  );
  const seenRef = useRef(epoch);
  const handledEpochRef = useRef<number | null>(null);
  const refetchRef = useRef(refetch);
  const getPostIdsRef = useRef(options?.getPostIds);
  const apolloClientRef = useRef(options?.apolloClient);

  refetchRef.current = refetch;
  getPostIdsRef.current = options?.getPostIds;
  apolloClientRef.current = options?.apolloClient;

  useEffect(() => {
    if (!cacheKey) {
      return;
    }

    const epochChanged = seenRef.current !== epoch;
    seenRef.current = epoch;

    if (!epochChanged && !keyIsRefreshing) {
      return;
    }

    if (handledEpochRef.current === epoch) {
      return;
    }

    handledEpochRef.current = epoch;

    const result = refetchRef.current();
    const timeoutId = window.setTimeout(() => {
      setPinnedHomeTabIsRefreshing(cacheKey, false);
    }, HOME_FEED_SOFT_REFRESH_SPINNER_TIMEOUT_MS);

    void Promise.resolve(result)
      .catch(() => {})
      .finally(() => {
        window.clearTimeout(timeoutId);
        setPinnedHomeTabIsRefreshing(cacheKey, false);

        const postIds = getPostIdsRef.current?.() ?? [];
        const client = apolloClientRef.current;

        if (!client || postIds.length === 0) {
          return;
        }

        void refetchFeedPostActionStats(client, postIds).catch(() => {});
      });

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [cacheKey, epoch, keyIsRefreshing]);

  return epoch;
};

export default usePinnedHomeTabSoftRefresh;
