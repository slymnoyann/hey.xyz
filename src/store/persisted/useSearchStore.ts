import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

/** A profile opened from a search, or words that were searched for. */
export interface SearchRecent {
  kind: "account" | "query";
  /** The account's address, or the words as they were typed. */
  value: string;
}

interface State {
  addRecent: (recent: SearchRecent) => void;
  clearRecents: () => void;
  /** Newest first. */
  recents: SearchRecent[];
  removeRecent: (recent: SearchRecent) => void;
}

const MAX_RECENTS = 6;
/** Until version 1 only profiles were kept, as a list of addresses. */
const PERSIST_VERSION = 1;

const isSameRecent = (left: SearchRecent, right: SearchRecent): boolean =>
  left.kind === right.kind &&
  left.value.toLowerCase() === right.value.toLowerCase();

export const migrateSearchRecents = (persistedState: unknown): State => {
  const { accounts } = (persistedState ?? {}) as { accounts?: unknown };
  const recents: SearchRecent[] = (Array.isArray(accounts) ? accounts : [])
    .filter((value): value is string => typeof value === "string")
    .map((value) => ({ kind: "account", value }));

  return { recents } as State;
};

const { store: searchStore, useStore: useSearchStore } =
  createPersistedTrackedStore<State>(
    (set) => ({
      addRecent: ({ kind, value }) =>
        set(({ recents }) => {
          const recent = { kind, value: value.trim() };

          return recent.value
            ? {
                recents: [
                  recent,
                  ...recents.filter((entry) => !isSameRecent(entry, recent))
                ].slice(0, MAX_RECENTS)
              }
            : {};
        }),
      clearRecents: () => set({ recents: [] }),
      recents: [],
      removeRecent: (recent) =>
        set(({ recents }) => ({
          recents: recents.filter((entry) => !isSameRecent(entry, recent))
        }))
    }),
    {
      migrate: migrateSearchRecents,
      name: Localstorage.SearchStore,
      version: PERSIST_VERSION
    }
  );

export { searchStore, useSearchStore };
