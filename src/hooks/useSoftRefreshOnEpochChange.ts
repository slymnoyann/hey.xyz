import type { ApolloClient } from "@apollo/client";
import { useEffect, useRef } from "react";
import type { HomeFeedType } from "@/data/enums";
import { refetchFeedPostActionStats } from "@/helpers/refetchFeedPostActionStats";
import {
  HOME_FEED_SOFT_REFRESH_SPINNER_TIMEOUT_MS,
  setHomeFeedIsRefreshing,
  useHomeFeedManualRefreshStore
} from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import { markHomeFeedTabRefreshed } from "@/store/non-persisted/home/useHomeFeedTabCoordinationStore";

interface SoftRefreshOnEpochChangeOptions {
  apolloClient?: ApolloClient<object>;
  /** Post IDs whose action stats should refresh after the feed refetch. */
  getPostIds?: () => readonly string[];
}

const finishHomeFeedSoftRefresh = (tab: HomeFeedType): void => {
  setHomeFeedIsRefreshing(tab, false);
  markHomeFeedTabRefreshed(tab);
};

const useSoftRefreshOnEpochChange = (
  tab: HomeFeedType | null | undefined,
  refetch: () => Promise<unknown> | unknown,
  options?: SoftRefreshOnEpochChangeOptions
): void => {
  const { isRefreshing, softRefreshEpoch } = useHomeFeedManualRefreshStore();
  const epoch = tab ? softRefreshEpoch[tab] : 0;
  const tabIsRefreshing = Boolean(tab && isRefreshing[tab]);
  const seenRef = useRef(epoch);
  const handledEpochRef = useRef<number | null>(null);
  const refetchRef = useRef(refetch);
  const getPostIdsRef = useRef(options?.getPostIds);
  const apolloClientRef = useRef(options?.apolloClient);

  refetchRef.current = refetch;
  getPostIdsRef.current = options?.getPostIds;
  apolloClientRef.current = options?.apolloClient;

  useEffect(() => {
    if (!tab) {
      return;
    }

    const epochChanged = seenRef.current !== epoch;
    seenRef.current = epoch;

    if (!epochChanged && !tabIsRefreshing) {
      return;
    }

    if (handledEpochRef.current === epoch) {
      return;
    }

    handledEpochRef.current = epoch;

    try {
      umami.track("home_feed_soft_refresh", { tab });
    } catch {
      //
    }

    const result = refetchRef.current();
    const timeoutId = window.setTimeout(() => {
      finishHomeFeedSoftRefresh(tab);
    }, HOME_FEED_SOFT_REFRESH_SPINNER_TIMEOUT_MS);

    Promise.resolve(result)
      .catch(() => {})
      .finally(() => {
        window.clearTimeout(timeoutId);
        finishHomeFeedSoftRefresh(tab);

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
  }, [epoch, tab, tabIsRefreshing]);
};

export default useSoftRefreshOnEpochChange;
