import { invalidateCachedPremiumTiers } from "@/helpers/prefetchPremiumTiers";
import { createTrackedStore } from "@/store/createTrackedStore";

const buildSearchRefreshKey = (tab: string, query: string): string =>
  `${tab}:${query}`;

interface SearchFeedManualRefreshState {
  refreshEpochByKey: Record<string, number>;
  bumpSearchFeedSoftRefresh: (tab: string, query: string) => void;
}

const {
  store: searchFeedManualRefreshStore,
  useStore: useSearchFeedManualRefreshStore
} = createTrackedStore<SearchFeedManualRefreshState>((set) => ({
  bumpSearchFeedSoftRefresh: (tab, query) => {
    const key = buildSearchRefreshKey(tab, query);
    invalidateCachedPremiumTiers();

    set((prev) => ({
      refreshEpochByKey: {
        ...prev.refreshEpochByKey,
        [key]: (prev.refreshEpochByKey[key] ?? 0) + 1
      }
    }));
  },
  refreshEpochByKey: {}
}));

const bumpSearchFeedSoftRefresh = (tab: string, query: string): void => {
  searchFeedManualRefreshStore.getState().bumpSearchFeedSoftRefresh(tab, query);
};

const getSearchFeedRefreshEpoch = (tab: string, query: string): number => {
  const key = buildSearchRefreshKey(tab, query);
  return searchFeedManualRefreshStore.getState().refreshEpochByKey[key] ?? 0;
};

export {
  bumpSearchFeedSoftRefresh,
  buildSearchRefreshKey,
  getSearchFeedRefreshEpoch,
  useSearchFeedManualRefreshStore
};
