import type { LeaderboardExcludedAccount } from "@/helpers/leaderboardExclusionSnapshot";
import type { PlatformViewTotals } from "@/helpers/supabase/postViewAnalytics";

/**
 * The lists that are the same for every visitor, in one cached file
 * (`public/shared-lists.php`): active premium members, accounts kept out of
 * suggestions and boards, and the all-time view totals.
 *
 * `null` means the file is not there (local dev has no PHP) or broken; callers
 * then read the source themselves, as they did before.
 */
export interface SharedPremiumMember {
  address: string;
  /** Unix seconds. */
  expiry: number;
  tier: number;
}

export interface SharedLists {
  excluded: LeaderboardExcludedAccount[];
  members: SharedPremiumMember[];
  memberByAddress: Map<string, SharedPremiumMember>;
  views: PlatformViewTotals | null;
}

const SHARED_LISTS_URL = "/shared-lists.json";
const FRESH_MS = 5 * 60_000;
/** After a failure, callers use their own source for this long. */
const FAILED_RETRY_MS = 60_000;
const TIMEOUT_MS = 6000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const parseSharedLists = (payload: unknown): SharedLists | null => {
  if (
    !isRecord(payload) ||
    !Array.isArray(payload.members) ||
    payload.members.length === 0 ||
    !isRecord(payload.excluded) ||
    !Array.isArray(payload.excluded.all) ||
    !isRecord(payload.excluded.some)
  ) {
    return null;
  }

  const members: SharedPremiumMember[] = [];

  for (const row of payload.members as unknown[]) {
    if (
      Array.isArray(row) &&
      typeof row[0] === "string" &&
      typeof row[1] === "number" &&
      typeof row[2] === "number"
    ) {
      members.push({ address: row[0], expiry: row[2], tier: row[1] });
    }
  }

  const excluded: LeaderboardExcludedAccount[] = [];

  for (const address of payload.excluded.all as unknown[]) {
    if (typeof address === "string") {
      excluded.push({ address, localName: "" });
    }
  }

  for (const [address, scopes] of Object.entries(payload.excluded.some)) {
    if (typeof scopes === "string") {
      excluded.push({
        address,
        excludeConnect: scopes.includes("c"),
        excludeHp: scopes.includes("h"),
        excludeRewards: scopes.includes("r"),
        localName: ""
      });
    }
  }

  const views = payload.views;

  return {
    excluded,
    memberByAddress: new Map(members.map((member) => [member.address, member])),
    members,
    views:
      isRecord(views) &&
      typeof views.postCount === "number" &&
      typeof views.totalCount === "number"
        ? { postCount: views.postCount, totalCount: views.totalCount }
        : null
  };
};

let current: SharedLists | null = null;
let settledAt = 0;
let inFlight: Promise<SharedLists | null> | null = null;

const load = async (): Promise<SharedLists | null> => {
  try {
    const response = await fetch(SHARED_LISTS_URL, {
      priority: "low",
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });

    return response.ok ? parseSharedLists(await response.json()) : null;
  } catch {
    return null;
  }
};

export const readSharedLists = (): Promise<SharedLists | null> => {
  const age = Date.now() - settledAt;

  if (settledAt > 0 && age < (current ? FRESH_MS : FAILED_RETRY_MS)) {
    return Promise.resolve(current);
  }

  inFlight ??= load()
    .then((lists) => {
      // A failed refresh keeps the older lists: still far closer to the truth.
      current = lists ?? current;
      settledAt = Date.now();
      return current;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
};

export const resetSharedListsForTests = (): void => {
  current = null;
  settledAt = 0;
  inFlight = null;
};
