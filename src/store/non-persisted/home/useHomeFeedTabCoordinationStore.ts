import type { HomeFeedType } from "@/data/enums";
import { createTrackedStore } from "@/store/createTrackedStore";

interface HomeFeedTabCoordinationState {
  highlightsHeadSnapshot: string;
  highlightsListUpdated: boolean;
  lastRefreshedAtByTab: Partial<Record<HomeFeedType, number>>;
  loadingByTab: Partial<Record<HomeFeedType, boolean>>;
  sharedVisiblePostId: string | null;
  clearHighlightsListUpdated: () => void;
  markTabRefreshed: (tab: HomeFeedType) => void;
  setHighlightsHeadSnapshot: (snapshot: string) => void;
  setHighlightsListUpdated: (updated: boolean) => void;
  setSharedVisiblePostId: (postId: string | null) => void;
  setTabFeedLoading: (tab: HomeFeedType, loading: boolean) => void;
}

const {
  store: homeFeedTabCoordinationStore,
  useStore: useHomeFeedTabCoordinationStore
} = createTrackedStore<HomeFeedTabCoordinationState>((set) => ({
  clearHighlightsListUpdated: () => set({ highlightsListUpdated: false }),
  highlightsHeadSnapshot: "",
  highlightsListUpdated: false,
  lastRefreshedAtByTab: {},
  loadingByTab: {},
  markTabRefreshed: (tab) =>
    set((prev) => ({
      lastRefreshedAtByTab: {
        ...prev.lastRefreshedAtByTab,
        [tab]: Date.now()
      }
    })),
  setHighlightsHeadSnapshot: (snapshot) =>
    set({ highlightsHeadSnapshot: snapshot }),
  setHighlightsListUpdated: (updated) =>
    set({ highlightsListUpdated: updated }),
  setSharedVisiblePostId: (postId) => set({ sharedVisiblePostId: postId }),
  setTabFeedLoading: (tab, loading) =>
    set((prev) => ({
      loadingByTab: {
        ...prev.loadingByTab,
        [tab]: loading
      }
    })),
  sharedVisiblePostId: null
}));

const markHomeFeedTabRefreshed = (tab: HomeFeedType): void => {
  homeFeedTabCoordinationStore.getState().markTabRefreshed(tab);
};

const getHomeFeedTabLastRefreshedAt = (tab: HomeFeedType): number | undefined =>
  homeFeedTabCoordinationStore.getState().lastRefreshedAtByTab[tab];

const shouldSkipHomeFeedPoll = (
  tab: HomeFeedType,
  skipWithinMs: number
): boolean => {
  const last = getHomeFeedTabLastRefreshedAt(tab);

  if (!last) {
    return false;
  }

  return Date.now() - last < skipWithinMs;
};

export {
  getHomeFeedTabLastRefreshedAt,
  homeFeedTabCoordinationStore,
  markHomeFeedTabRefreshed,
  shouldSkipHomeFeedPoll,
  useHomeFeedTabCoordinationStore
};
