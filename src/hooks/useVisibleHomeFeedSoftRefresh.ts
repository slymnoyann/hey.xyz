import { useCallback, useMemo } from "react";
import { bumpVisibleHomeFeedSoftRefresh } from "@/helpers/bumpVisibleHomeFeedSoftRefresh";
import { resolveHomeFeedVirtuaCacheKey } from "@/helpers/navigation/captureVisibleFeedAnchor";
import { useHomePinnedFeedTabs } from "@/hooks/useHomePinnedFeedTabs";
import {
  type BumpHomeFeedSoftRefreshOptions,
  setHomeFeedIsRefreshing,
  useHomeFeedManualRefreshStore
} from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import {
  setPinnedHomeTabIsRefreshing,
  usePinnedHomeTabRefreshStore
} from "@/store/non-persisted/home/usePinnedHomeTabRefreshStore";
import { useHomeTabStore } from "@/store/persisted/useHomeTabStore";

const useVisibleHomeFeedSoftRefresh = () => {
  const { feedType, activeGroupAddress } = useHomeTabStore();
  const pinnedGroups = useHomePinnedFeedTabs();
  const { isRefreshing } = useHomeFeedManualRefreshStore();
  const { isRefreshingByKey } = usePinnedHomeTabRefreshStore();

  const input = useMemo(() => {
    const pinned =
      pinnedGroups.find((group) => group.address === activeGroupAddress) ??
      null;

    return {
      activeGroupAddress,
      feedType,
      groupFeedAddress: pinned?.kind === "group" ? pinned.feedAddress : null
    };
  }, [activeGroupAddress, feedType, pinnedGroups]);

  const cacheKey = resolveHomeFeedVirtuaCacheKey(input);
  const pinnedKey = cacheKey?.toLowerCase();
  const isVisibleRefreshing = Boolean(
    input.activeGroupAddress
      ? pinnedKey && isRefreshingByKey[pinnedKey]
      : isRefreshing[feedType]
  );

  const bumpVisible = useCallback(
    (options?: BumpHomeFeedSoftRefreshOptions): void => {
      bumpVisibleHomeFeedSoftRefresh(input, options);
    },
    [input]
  );

  const clearVisibleRefreshing = useCallback((): void => {
    if (input.activeGroupAddress) {
      if (cacheKey) {
        setPinnedHomeTabIsRefreshing(cacheKey, false);
      }
      return;
    }

    setHomeFeedIsRefreshing(feedType, false);
  }, [cacheKey, feedType, input.activeGroupAddress]);

  return {
    bumpVisible,
    clearVisibleRefreshing,
    feedType,
    isVisibleRefreshing
  };
};

export default useVisibleHomeFeedSoftRefresh;
