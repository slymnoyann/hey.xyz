import type { AccountFeedType } from "@/data/enums";
import { invalidateCachedPremiumTiers } from "@/helpers/prefetchPremiumTiers";
import { createTrackedStore } from "@/store/createTrackedStore";

const buildAccountFeedRefreshKey = (
  address: string,
  tab: AccountFeedType
): string => `${address}:${tab}`;

interface AccountFeedManualRefreshState {
  refreshEpochByKey: Record<string, number>;
  bumpAccountFeedSoftRefresh: (address: string, tab: AccountFeedType) => void;
}

const {
  store: accountFeedManualRefreshStore,
  useStore: useAccountFeedManualRefreshStore
} = createTrackedStore<AccountFeedManualRefreshState>((set) => ({
  bumpAccountFeedSoftRefresh: (address, tab) => {
    const key = buildAccountFeedRefreshKey(address, tab);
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

const bumpAccountFeedSoftRefresh = (
  address: string,
  tab: AccountFeedType
): void => {
  accountFeedManualRefreshStore
    .getState()
    .bumpAccountFeedSoftRefresh(address, tab);
};

export {
  bumpAccountFeedSoftRefresh,
  buildAccountFeedRefreshKey,
  useAccountFeedManualRefreshStore
};
