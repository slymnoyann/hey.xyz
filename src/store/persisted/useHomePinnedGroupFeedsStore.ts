import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

export interface PinnedHomeGroupFeed {
  address: string;
  feedAddress: string;
  name: string;
}

interface State {
  allPostsByAccount: Record<string, boolean>;
  byAccount: Record<string, PinnedHomeGroupFeed[]>;
  getPinnedGroups: (accountAddress: string) => PinnedHomeGroupFeed[];
  isAllPostsPinned: (accountAddress: string) => boolean;
  isPinned: (accountAddress: string, groupAddress: string) => boolean;
  pinAllPosts: (accountAddress: string) => void;
  pinGroup: (accountAddress: string, group: PinnedHomeGroupFeed) => void;
  unpinAllPosts: (accountAddress: string) => void;
  unpinGroup: (accountAddress: string, groupAddress: string) => void;
}

const normalizeAddress = (address: string): string => address.toLowerCase();

const {
  store: homePinnedGroupFeedsStore,
  useStore: useHomePinnedGroupFeedsStore
} = createPersistedTrackedStore<State>(
  (set, get) => ({
    allPostsByAccount: {},
    byAccount: {},
    getPinnedGroups: (accountAddress) => {
      const key = normalizeAddress(accountAddress);
      return get().byAccount[key] ?? [];
    },
    isAllPostsPinned: (accountAddress) => {
      const key = normalizeAddress(accountAddress);
      return Boolean(get().allPostsByAccount?.[key]);
    },
    isPinned: (accountAddress, groupAddress) => {
      const key = normalizeAddress(accountAddress);
      const groupKey = normalizeAddress(groupAddress);
      return (get().byAccount[key] ?? []).some(
        (group) => group.address === groupKey
      );
    },
    pinAllPosts: (accountAddress) => {
      const key = normalizeAddress(accountAddress);

      set((state) => ({
        allPostsByAccount: {
          ...(state.allPostsByAccount ?? {}),
          [key]: true
        }
      }));
    },
    pinGroup: (accountAddress, group) => {
      const key = normalizeAddress(accountAddress);
      const address = normalizeAddress(group.address);
      const feedAddress = normalizeAddress(group.feedAddress);
      const name = group.name.trim() || address;

      if (!address.startsWith("0x") || !feedAddress.startsWith("0x")) {
        return;
      }

      set((state) => {
        const previous = state.byAccount[key] ?? [];
        if (previous.some((item) => item.address === address)) {
          return {
            byAccount: {
              ...state.byAccount,
              [key]: previous.map((item) =>
                item.address === address ? { address, feedAddress, name } : item
              )
            }
          };
        }

        return {
          byAccount: {
            ...state.byAccount,
            [key]: [...previous, { address, feedAddress, name }]
          }
        };
      });
    },
    unpinAllPosts: (accountAddress) => {
      const key = normalizeAddress(accountAddress);

      set((state) => ({
        allPostsByAccount: {
          ...(state.allPostsByAccount ?? {}),
          [key]: false
        }
      }));
    },
    unpinGroup: (accountAddress, groupAddress) => {
      const key = normalizeAddress(accountAddress);
      const groupKey = normalizeAddress(groupAddress);

      set((state) => ({
        byAccount: {
          ...state.byAccount,
          [key]: (state.byAccount[key] ?? []).filter(
            (item) => item.address !== groupKey
          )
        }
      }));
    }
  }),
  { name: Localstorage.HomePinnedGroupFeedsStore }
);

export { homePinnedGroupFeedsStore, useHomePinnedGroupFeedsStore };
