import { HomeFeedType } from "@/data/enums";
import {
  clearHomeFeedTabSoftRefreshCaches,
  shouldPreserveHomeFeedSoftRefreshScroll
} from "@/helpers/clearHomeFeedTabSoftRefreshCaches";
import { broadcastCrossTabFeed } from "@/helpers/crossTabFeedBus";
import { invalidateCachedPremiumTiers } from "@/helpers/prefetchPremiumTiers";
import { createTrackedStore } from "@/store/createTrackedStore";

const zeroEpoch = (): Record<HomeFeedType, number> => ({
  [HomeFeedType.ALL_POSTS]: 0,
  [HomeFeedType.FOLLOWING]: 0,
  [HomeFeedType.HIGHLIGHTS]: 0
});

const zeroRefreshing = (): Record<HomeFeedType, boolean> => ({
  [HomeFeedType.ALL_POSTS]: false,
  [HomeFeedType.FOLLOWING]: false,
  [HomeFeedType.HIGHLIGHTS]: false
});

const zeroPreserveScrollLatch = (): Record<HomeFeedType, boolean> => ({
  [HomeFeedType.ALL_POSTS]: false,
  [HomeFeedType.FOLLOWING]: false,
  [HomeFeedType.HIGHLIGHTS]: false
});

export const HOME_FEED_SOFT_REFRESH_SPINNER_TIMEOUT_MS = 8_000;

export interface BumpHomeFeedSoftRefreshOptions {
  /** When false, active tab suffix spinner is skipped (e.g. left nav Home). */
  showTabSpinner?: boolean;
  /** When false, soft refresh resets feed scroll position. Defaults to true. */
  preserveScroll?: boolean;
}

interface HomeFeedManualRefreshState {
  refreshEpoch: Record<HomeFeedType, number>;
  softRefreshEpoch: Record<HomeFeedType, number>;
  softRefreshPreserveScrollByTab: Record<HomeFeedType, boolean>;
  isRefreshing: Record<HomeFeedType, boolean>;
  tabRefreshIndicator: Record<HomeFeedType, boolean>;
  bumpHomeFeedManualRefresh: (tab: HomeFeedType) => void;
  bumpHomeFeedSoftRefresh: (
    tab: HomeFeedType,
    options?: BumpHomeFeedSoftRefreshOptions
  ) => void;
  clearSoftRefreshPreserveScroll: (tab: HomeFeedType) => void;
  setHomeFeedIsRefreshing: (tab: HomeFeedType, refreshing: boolean) => void;
}

const {
  store: homeFeedManualRefreshStore,
  useStore: useHomeFeedManualRefreshStore
} = createTrackedStore<HomeFeedManualRefreshState>((set) => ({
  bumpHomeFeedManualRefresh: (tab) =>
    set((prev) => ({
      refreshEpoch: {
        ...prev.refreshEpoch,
        [tab]: prev.refreshEpoch[tab] + 1
      }
    })),
  bumpHomeFeedSoftRefresh: (tab, options) => {
    const showTabSpinner = options?.showTabSpinner !== false;
    const preserveScroll = shouldPreserveHomeFeedSoftRefreshScroll(
      tab,
      options?.preserveScroll
    );

    clearHomeFeedTabSoftRefreshCaches(tab, {
      preserveScroll
    });
    invalidateCachedPremiumTiers();

    set((prev) => ({
      isRefreshing: { ...prev.isRefreshing, [tab]: true },
      softRefreshEpoch: {
        ...prev.softRefreshEpoch,
        [tab]: prev.softRefreshEpoch[tab] + 1
      },
      softRefreshPreserveScrollByTab: {
        ...prev.softRefreshPreserveScrollByTab,
        [tab]: preserveScroll
      },
      tabRefreshIndicator: showTabSpinner
        ? { ...prev.tabRefreshIndicator, [tab]: true }
        : prev.tabRefreshIndicator
    }));
  },
  clearSoftRefreshPreserveScroll: (tab) =>
    set((prev) => {
      if (!prev.softRefreshPreserveScrollByTab[tab]) {
        return prev;
      }

      return {
        softRefreshPreserveScrollByTab: {
          ...prev.softRefreshPreserveScrollByTab,
          [tab]: false
        }
      };
    }),
  isRefreshing: zeroRefreshing(),
  refreshEpoch: zeroEpoch(),
  setHomeFeedIsRefreshing: (tab, refreshing) =>
    set((prev) => {
      if (prev.isRefreshing[tab] === refreshing) {
        return prev;
      }
      return {
        isRefreshing: { ...prev.isRefreshing, [tab]: refreshing },
        tabRefreshIndicator: refreshing
          ? prev.tabRefreshIndicator
          : { ...prev.tabRefreshIndicator, [tab]: false }
      };
    }),
  softRefreshEpoch: zeroEpoch(),
  softRefreshPreserveScrollByTab: zeroPreserveScrollLatch(),
  tabRefreshIndicator: zeroRefreshing()
}));

const bumpHomeFeedManualRefresh = (tab: HomeFeedType): void => {
  homeFeedManualRefreshStore.getState().bumpHomeFeedManualRefresh(tab);
};

const bumpHomeFeedSoftRefresh = (
  tab: HomeFeedType,
  options?: BumpHomeFeedSoftRefreshOptions
): void => {
  homeFeedManualRefreshStore.getState().bumpHomeFeedSoftRefresh(tab, options);
  broadcastCrossTabFeed({
    preserveScroll: shouldPreserveHomeFeedSoftRefreshScroll(
      tab,
      options?.preserveScroll
    ),
    tab,
    type: "soft-refresh"
  });
};

const applyHomeFeedSoftRefreshRemote = (
  tab: HomeFeedType,
  options?: BumpHomeFeedSoftRefreshOptions
): void => {
  homeFeedManualRefreshStore.getState().bumpHomeFeedSoftRefresh(tab, options);
};

const setHomeFeedIsRefreshing = (
  tab: HomeFeedType,
  refreshing: boolean
): void => {
  homeFeedManualRefreshStore
    .getState()
    .setHomeFeedIsRefreshing(tab, refreshing);
};

const clearSoftRefreshPreserveScroll = (tab: HomeFeedType): void => {
  homeFeedManualRefreshStore.getState().clearSoftRefreshPreserveScroll(tab);
};

export {
  applyHomeFeedSoftRefreshRemote,
  bumpHomeFeedManualRefresh,
  bumpHomeFeedSoftRefresh,
  clearSoftRefreshPreserveScroll,
  homeFeedManualRefreshStore,
  setHomeFeedIsRefreshing,
  useHomeFeedManualRefreshStore
};
