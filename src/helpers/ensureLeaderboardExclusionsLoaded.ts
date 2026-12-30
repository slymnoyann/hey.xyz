import {
  applyLeaderboardExcludedAccounts,
  markLeaderboardExclusionLoadFailed,
  persistLeaderboardExcludedAccountsToSession
} from "@/helpers/leaderboardExclusionSnapshot";
import { readSharedLists } from "@/helpers/sharedLists";
import { fetchLeaderboardExcludedAccounts } from "@/helpers/supabase/fetchLeaderboardExcludedAccounts";

let loadPromise: Promise<boolean> | null = null;
let lastLoadedAt = 0;

/**
 * The list is curated by hand and changes rarely, yet Discover, Connect, the
 * leaderboards and search all ask for it on mount. Without a freshness window
 * every return to Home re-downloaded it. A successful read is reused for a few
 * minutes; a failed one is retried on the next call.
 */
const LEADERBOARD_EXCLUSIONS_FRESH_MS = 5 * 60_000;

const loadLeaderboardExcludedAccounts = async (): Promise<boolean> => {
  const shared = await readSharedLists();
  const result = shared
    ? { accounts: shared.excluded, ok: true }
    : await fetchLeaderboardExcludedAccounts();

  if (!result.ok) {
    markLeaderboardExclusionLoadFailed();
    return false;
  }

  applyLeaderboardExcludedAccounts(result.accounts);
  persistLeaderboardExcludedAccountsToSession(result.accounts);
  lastLoadedAt = Date.now();
  return true;
};

export const ensureLeaderboardExclusionsLoaded = (): Promise<boolean> => {
  if (
    !loadPromise &&
    lastLoadedAt > 0 &&
    Date.now() - lastLoadedAt < LEADERBOARD_EXCLUSIONS_FRESH_MS
  ) {
    return Promise.resolve(true);
  }

  loadPromise ??= loadLeaderboardExcludedAccounts().finally(() => {
    loadPromise = null;
  });

  return loadPromise;
};
