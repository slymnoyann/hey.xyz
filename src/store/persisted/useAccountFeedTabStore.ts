import { AccountFeedType } from "@/data/enums";
import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

interface State {
  feedTypeByAddress: Partial<Record<string, AccountFeedType>>;
  getFeedTypeForAddress: (address: string) => AccountFeedType;
  setFeedTypeForAddress: (address: string, feedType: AccountFeedType) => void;
}

const normalizeAddressKey = (address: string): string => address.toLowerCase();

const { store, useStore: useAccountFeedTabStore } =
  createPersistedTrackedStore<State>(
    (set, get) => ({
      feedTypeByAddress: {},
      getFeedTypeForAddress: (address) =>
        get().feedTypeByAddress[normalizeAddressKey(address)] ??
        AccountFeedType.Feed,
      setFeedTypeForAddress: (address, feedType) =>
        set((state) => ({
          feedTypeByAddress: {
            ...state.feedTypeByAddress,
            [normalizeAddressKey(address)]: feedType
          }
        }))
    }),
    { name: Localstorage.AccountTabStore }
  );

/** Calls back when another tab of any profile is chosen, before it is drawn. */
export const subscribeToAccountFeedTabSwitch = (
  onSwitch: () => void
): (() => void) =>
  store.subscribe((next, previous) => {
    if (next.feedTypeByAddress !== previous.feedTypeByAddress) {
      onSwitch();
    }
  });

export { useAccountFeedTabStore };
