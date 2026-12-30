import { createTrackedStore } from "@/store/createTrackedStore";
import type { AccountLike } from "@/types/lensFragments";

interface State {
  cachedAccount: AccountLike | null;
  setCachedAccount: (account: AccountLike | null) => void;
  viewTransitionAccountId: string | null;
}

const { store: accountLinkStore, useStore: useAccountLinkStore } =
  createTrackedStore<State>((set) => ({
    cachedAccount: null,
    setCachedAccount: (account) => set(() => ({ cachedAccount: account })),
    viewTransitionAccountId: null
  }));

export { accountLinkStore, useAccountLinkStore };
