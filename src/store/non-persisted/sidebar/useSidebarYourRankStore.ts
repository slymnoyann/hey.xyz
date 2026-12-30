import type { AuthorPayoutTotalsRankedRow } from "@/helpers/supabase/fetchAuthorPayoutTotalsLeaderboard";
import type { AccountFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface SidebarYourRankEntry {
  account: AccountFragment | null;
  fetchedAt: number;
  row: AuthorPayoutTotalsRankedRow | null;
}

interface SidebarYourRankState {
  clearEntry: (address?: string) => void;
  entries: Record<string, SidebarYourRankEntry>;
  setEntry: (
    address: string,
    entry: Pick<SidebarYourRankEntry, "account" | "row">
  ) => void;
}

const normalizeAddressKey = (address: string): string => address.toLowerCase();

const { store: sidebarYourRankStore, useStore: useSidebarYourRankStore } =
  createTrackedStore<SidebarYourRankState>((set) => ({
    clearEntry: (address) =>
      set((state) => {
        if (!address) {
          return { entries: {} };
        }

        const next = { ...state.entries };
        delete next[normalizeAddressKey(address)];
        return { entries: next };
      }),
    entries: {},
    setEntry: (address, entry) =>
      set((state) => ({
        entries: {
          ...state.entries,
          [normalizeAddressKey(address)]: {
            account: entry.account,
            fetchedAt: Date.now(),
            row: entry.row
          }
        }
      }))
  }));

export { sidebarYourRankStore };
export default useSidebarYourRankStore;
