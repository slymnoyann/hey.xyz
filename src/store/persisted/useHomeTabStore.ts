import { HomeFeedType } from "@/data/enums";
import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

interface State {
  activeGroupAddress: string | null;
  feedType: HomeFeedType;
  setActiveGroupAddress: (address: string | null) => void;
  setFeedType: (feedType: HomeFeedType) => void;
}

const normalizeAddress = (address: string): string => address.toLowerCase();

const { store: homeTabStore, useStore: useHomeTabStore } =
  createPersistedTrackedStore<State>(
    (set) => ({
      activeGroupAddress: null,
      feedType: HomeFeedType.HIGHLIGHTS,
      setActiveGroupAddress: (address) =>
        set(() => ({
          activeGroupAddress: address ? normalizeAddress(address) : null
        })),
      setFeedType: (feedType) =>
        set(() => ({
          activeGroupAddress: null,
          feedType
        }))
    }),
    {
      name: Localstorage.HomeTabStore,
      onRehydrateStorage: () => (state, error) => {
        // Every page load opens Home on Discover (Keşfet), whatever tab the
        // last visit ended on; a `?tab=` link still picks its tab afterwards
        // (useHomeFeedTabFromUrl). Within a visit the chosen tab is kept.
        if (!error && state) {
          state.setFeedType(HomeFeedType.HIGHLIGHTS);
        }
      }
    }
  );

/** Calls back when another tab is chosen, before React has drawn it. */
export const subscribeToHomeTabSwitch = (onSwitch: () => void): (() => void) =>
  homeTabStore.subscribe((next, previous) => {
    if (
      next.feedType !== previous.feedType ||
      next.activeGroupAddress !== previous.activeGroupAddress
    ) {
      onSwitch();
    }
  });

export { homeTabStore, useHomeTabStore };
