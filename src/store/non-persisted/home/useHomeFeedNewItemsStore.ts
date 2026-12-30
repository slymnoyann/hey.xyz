import { HomeFeedType } from "@/data/enums";
import { broadcastCrossTabFeed } from "@/helpers/crossTabFeedBus";
import { NEW_POST_HIGHLIGHT_DURATION_MS } from "@/helpers/homeFeedNewItems";
import { createTrackedStore } from "@/store/createTrackedStore";

const zeroCount = (): Record<HomeFeedType, number> => ({
  [HomeFeedType.ALL_POSTS]: 0,
  [HomeFeedType.FOLLOWING]: 0,
  [HomeFeedType.HIGHLIGHTS]: 0
});

const zeroFlag = (): Record<HomeFeedType, boolean> => ({
  [HomeFeedType.ALL_POSTS]: false,
  [HomeFeedType.FOLLOWING]: false,
  [HomeFeedType.HIGHLIGHTS]: false
});

const emptyIds = (): Record<HomeFeedType, string[]> => ({
  [HomeFeedType.ALL_POSTS]: [],
  [HomeFeedType.FOLLOWING]: [],
  [HomeFeedType.HIGHLIGHTS]: []
});

interface HomeFeedNewItemsPayload {
  capped: boolean;
  count: number;
  postIds: string[];
}

interface HomeFeedNewItemsState {
  clearAllNewItems: () => void;
  clearHighlights: (tab: HomeFeedType) => void;
  clearNewItems: (tab: HomeFeedType) => void;
  highlightedPostIdsByTab: Record<HomeFeedType, string[]>;
  newItemCountByTab: Record<HomeFeedType, number>;
  newItemCountCappedByTab: Record<HomeFeedType, boolean>;
  newPostIdsByTab: Record<HomeFeedType, string[]>;
  setHighlightedPostIds: (tab: HomeFeedType, postIds: string[]) => void;
  setNewItems: (tab: HomeFeedType, payload: HomeFeedNewItemsPayload) => void;
}

const highlightClearTimers: Partial<Record<HomeFeedType, number>> = {};

const scheduleHighlightClear = (tab: HomeFeedType): void => {
  const existing = highlightClearTimers[tab];

  if (existing) {
    window.clearTimeout(existing);
  }

  highlightClearTimers[tab] = window.setTimeout(() => {
    homeFeedNewItemsStore.getState().clearHighlights(tab);
    broadcastCrossTabFeed({ tab, type: "clear-highlights" });
    delete highlightClearTimers[tab];
  }, NEW_POST_HIGHLIGHT_DURATION_MS);
};

const { store: homeFeedNewItemsStore, useStore: useHomeFeedNewItemsStore } =
  createTrackedStore<HomeFeedNewItemsState>((set) => ({
    clearAllNewItems: () =>
      set({
        highlightedPostIdsByTab: emptyIds(),
        newItemCountByTab: zeroCount(),
        newItemCountCappedByTab: zeroFlag(),
        newPostIdsByTab: emptyIds()
      }),
    clearHighlights: (tab) =>
      set((prev) => ({
        highlightedPostIdsByTab: {
          ...prev.highlightedPostIdsByTab,
          [tab]: []
        }
      })),
    clearNewItems: (tab) =>
      set((prev) => {
        if (
          prev.newItemCountByTab[tab] === 0 &&
          !prev.newItemCountCappedByTab[tab] &&
          prev.newPostIdsByTab[tab].length === 0
        ) {
          return prev;
        }

        return {
          newItemCountByTab: { ...prev.newItemCountByTab, [tab]: 0 },
          newItemCountCappedByTab: {
            ...prev.newItemCountCappedByTab,
            [tab]: false
          },
          newPostIdsByTab: { ...prev.newPostIdsByTab, [tab]: [] }
        };
      }),
    highlightedPostIdsByTab: emptyIds(),
    newItemCountByTab: zeroCount(),
    newItemCountCappedByTab: zeroFlag(),
    newPostIdsByTab: emptyIds(),
    setHighlightedPostIds: (tab, postIds) =>
      set((prev) => ({
        highlightedPostIdsByTab: {
          ...prev.highlightedPostIdsByTab,
          [tab]: postIds
        }
      })),
    setNewItems: (tab, payload) =>
      set((prev) => {
        const sameCount = prev.newItemCountByTab[tab] === payload.count;
        const sameCapped = prev.newItemCountCappedByTab[tab] === payload.capped;
        const sameIds =
          prev.newPostIdsByTab[tab].length === payload.postIds.length &&
          prev.newPostIdsByTab[tab].every(
            (id, index) => id === payload.postIds[index]
          );

        if (sameCount && sameCapped && sameIds) {
          return prev;
        }

        return {
          newItemCountByTab: {
            ...prev.newItemCountByTab,
            [tab]: payload.count
          },
          newItemCountCappedByTab: {
            ...prev.newItemCountCappedByTab,
            [tab]: payload.capped
          },
          newPostIdsByTab: {
            ...prev.newPostIdsByTab,
            [tab]: payload.postIds
          }
        };
      })
  }));

const setHomeFeedNewItems = (
  tab: HomeFeedType,
  payload: HomeFeedNewItemsPayload
): void => {
  homeFeedNewItemsStore.getState().setNewItems(tab, payload);
  broadcastCrossTabFeed({
    capped: payload.capped,
    count: payload.count,
    postIds: payload.postIds,
    tab,
    type: "new-items"
  });
};

const clearHomeFeedNewItems = (tab: HomeFeedType): void => {
  homeFeedNewItemsStore.getState().clearNewItems(tab);
  broadcastCrossTabFeed({
    capped: false,
    count: 0,
    postIds: [],
    tab,
    type: "new-items"
  });
};

const activateNewPostHighlights = (tab: HomeFeedType): void => {
  const postIds = [
    ...(homeFeedNewItemsStore.getState().newPostIdsByTab[tab] ?? [])
  ];

  homeFeedNewItemsStore.getState().clearNewItems(tab);
  homeFeedNewItemsStore.getState().setHighlightedPostIds(tab, postIds);

  broadcastCrossTabFeed({
    capped: false,
    count: 0,
    postIds: [],
    tab,
    type: "new-items"
  });
  broadcastCrossTabFeed({ postIds, tab, type: "highlight-new-items" });

  if (postIds.length > 0) {
    scheduleHighlightClear(tab);
  }
};

const applyHomeFeedNewItemCountRemote = (
  tab: HomeFeedType,
  payload: HomeFeedNewItemsPayload
): void => {
  homeFeedNewItemsStore.getState().setNewItems(tab, payload);
};

const applyHighlightedPostIdsRemote = (
  tab: HomeFeedType,
  postIds: string[]
): void => {
  homeFeedNewItemsStore.getState().setHighlightedPostIds(tab, postIds);

  if (postIds.length > 0) {
    scheduleHighlightClear(tab);
  }
};

const applyClearHighlightsRemote = (tab: HomeFeedType): void => {
  homeFeedNewItemsStore.getState().clearHighlights(tab);
};

export {
  activateNewPostHighlights,
  applyClearHighlightsRemote,
  applyHighlightedPostIdsRemote,
  applyHomeFeedNewItemCountRemote,
  clearHomeFeedNewItems,
  homeFeedNewItemsStore,
  setHomeFeedNewItems,
  useHomeFeedNewItemsStore
};
