import { invalidateCachedPremiumTiers } from "@/helpers/prefetchPremiumTiers";
import { createTrackedStore } from "@/store/createTrackedStore";

interface PinnedHomeTabRefreshState {
  epochByKey: Record<string, number>;
  isRefreshingByKey: Record<string, boolean>;
  bumpPinnedHomeTabSoftRefresh: (cacheKey: string) => void;
  setPinnedHomeTabIsRefreshing: (cacheKey: string, refreshing: boolean) => void;
}

const {
  store: pinnedHomeTabRefreshStore,
  useStore: usePinnedHomeTabRefreshStore
} = createTrackedStore<PinnedHomeTabRefreshState>((set) => ({
  bumpPinnedHomeTabSoftRefresh: (cacheKey) => {
    const key = cacheKey.toLowerCase();
    invalidateCachedPremiumTiers();

    set((prev) => ({
      epochByKey: {
        ...prev.epochByKey,
        [key]: (prev.epochByKey[key] ?? 0) + 1
      },
      isRefreshingByKey: {
        ...prev.isRefreshingByKey,
        [key]: true
      }
    }));
  },
  epochByKey: {},
  isRefreshingByKey: {},
  setPinnedHomeTabIsRefreshing: (cacheKey, refreshing) => {
    const key = cacheKey.toLowerCase();

    set((prev) => {
      if (prev.isRefreshingByKey[key] === refreshing) {
        return prev;
      }

      return {
        isRefreshingByKey: {
          ...prev.isRefreshingByKey,
          [key]: refreshing
        }
      };
    });
  }
}));

const bumpPinnedHomeTabSoftRefresh = (cacheKey: string): void => {
  pinnedHomeTabRefreshStore.getState().bumpPinnedHomeTabSoftRefresh(cacheKey);
};

const getPinnedHomeTabRefreshEpoch = (cacheKey: string): number => {
  const key = cacheKey.toLowerCase();
  return pinnedHomeTabRefreshStore.getState().epochByKey[key] ?? 0;
};

const getPinnedHomeTabIsRefreshing = (cacheKey: string): boolean => {
  const key = cacheKey.toLowerCase();
  return Boolean(pinnedHomeTabRefreshStore.getState().isRefreshingByKey[key]);
};

const setPinnedHomeTabIsRefreshing = (
  cacheKey: string,
  refreshing: boolean
): void => {
  pinnedHomeTabRefreshStore
    .getState()
    .setPinnedHomeTabIsRefreshing(cacheKey, refreshing);
};

export {
  bumpPinnedHomeTabSoftRefresh,
  getPinnedHomeTabIsRefreshing,
  getPinnedHomeTabRefreshEpoch,
  pinnedHomeTabRefreshStore,
  setPinnedHomeTabIsRefreshing,
  usePinnedHomeTabRefreshStore
};
