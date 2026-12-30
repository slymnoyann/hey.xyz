import { isCrawler } from "@/helpers/isCrawler";
import { withRouteDataCache } from "@/helpers/navigation/routeDataCache";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";

export interface AuthorPayoutTotalsRow {
  gho_hp?: number | string;
  hub_wei: string;
  interaction_hp?: number | string;
  last_payout_at: string | null;
  leaderboard_total_points?: number | string;
  payout_author_address: string;
  payout_count: number;
  referral_hp?: number | string;
  rule_wei: string;
  total_author_wei: string;
  total_hp?: number | string;
  updated_at?: string;
}

export interface AuthorPayoutTotalsRankedRow extends AuthorPayoutTotalsRow {
  rank: number;
}

interface AuthorPayoutTotalsPageResult {
  rows: AuthorPayoutTotalsRow[];
  totalCount: number;
}

interface LeaderboardSnapshotRow {
  account_address: string;
  gho_hp: number | string;
  hub_wei: string;
  interaction_hp: number | string;
  last_payout_at: string | null;
  payout_count: number;
  referral_hp: number | string;
  rule_wei: string;
  total_author_wei: string;
  total_points: number | string;
  updated_at?: string;
}

export const AUTHOR_PAYOUT_TOTALS_PAGE_SIZE = 20;

const LEADERBOARD_ORDER = "total_points.desc,account_address.asc";

const LEADERBOARD_SELECT =
  "account_address,total_author_wei,hub_wei,rule_wei,payout_count,interaction_hp,referral_hp,gho_hp,total_points,last_payout_at,updated_at";

const mapLeaderboardSnapshotRow = (
  row: LeaderboardSnapshotRow
): AuthorPayoutTotalsRow => {
  const interactionHp =
    typeof row.interaction_hp === "number"
      ? row.interaction_hp
      : Number.parseInt(String(row.interaction_hp), 10) || 0;
  const referralHp =
    typeof row.referral_hp === "number"
      ? row.referral_hp
      : Number.parseInt(String(row.referral_hp), 10) || 0;

  return {
    gho_hp: row.gho_hp,
    hub_wei: row.hub_wei,
    interaction_hp: row.interaction_hp,
    last_payout_at: row.last_payout_at,
    leaderboard_total_points: row.total_points,
    payout_author_address: row.account_address,
    payout_count: row.payout_count,
    referral_hp: row.referral_hp,
    rule_wei: row.rule_wei,
    total_author_wei: row.total_author_wei,
    total_hp: interactionHp + referralHp,
    updated_at: row.updated_at
  };
};

export const parseLeaderboardTotalHp = (row: AuthorPayoutTotalsRow): number => {
  if (
    typeof row.leaderboard_total_points === "number" &&
    Number.isFinite(row.leaderboard_total_points)
  ) {
    return row.leaderboard_total_points;
  }

  if (typeof row.leaderboard_total_points === "string") {
    const parsed = Number.parseInt(row.leaderboard_total_points, 10);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  if (typeof row.total_hp === "number" && Number.isFinite(row.total_hp)) {
    return row.total_hp;
  }

  if (typeof row.total_hp === "string") {
    const parsed = Number.parseInt(row.total_hp, 10);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  if (
    typeof row.interaction_hp === "number" &&
    Number.isFinite(row.interaction_hp)
  ) {
    return row.interaction_hp;
  }

  if (typeof row.interaction_hp === "string") {
    const parsed = Number.parseInt(row.interaction_hp, 10);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return 0;
};

const parseContentRangeTotal = (contentRange: string | null): number => {
  if (!contentRange) {
    return 0;
  }

  const match = contentRange.match(/\/(\d+|\*)$/);

  if (!match || match[1] === "*") {
    return 0;
  }

  return Number.parseInt(match[1], 10);
};

const getSupabaseHeaders = (config: { anonKey: string }): HeadersInit => ({
  Accept: "application/json",
  Authorization: `Bearer ${config.anonKey}`,
  apikey: config.anonKey
});

const isValidTotalsRow = (
  row: AuthorPayoutTotalsRow
): row is AuthorPayoutTotalsRow =>
  typeof row.payout_author_address === "string" &&
  typeof row.total_author_wei === "string";

const isValidLeaderboardSnapshotRow = (
  row: LeaderboardSnapshotRow
): row is LeaderboardSnapshotRow =>
  typeof row.account_address === "string" &&
  typeof row.total_author_wei === "string";

// Same result as viem's `getAddress(address).toLowerCase()`: getAddress only
// format-checks (strict: false) and its checksum is discarded by the
// lowercase, so a plain regex keeps viem (and keccak) out of the entry chunk.
const ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

const normalizePayoutAuthorAddress = (address: string): string | null =>
  ADDRESS_PATTERN.test(address) ? address.toLowerCase() : null;

const PROFILE_TOTALS_SELECT =
  "payout_author_address,total_author_wei,hub_wei,rule_wei,payout_count,last_payout_at,updated_at";

export const fetchAuthorPayoutTotalByAddress = async (
  address: string
): Promise<AuthorPayoutTotalsRow | null> => {
  const config = getSupabaseConfig();
  const normalizedAddress = normalizePayoutAuthorAddress(address);

  // Optional profile stat; crawlers skip it to keep their resource budget for
  // the page content (see isCrawler).
  if (!config || !normalizedAddress || isCrawler()) {
    return null;
  }

  const params = new URLSearchParams({
    payout_author_address: `eq.${normalizedAddress}`,
    select: PROFILE_TOTALS_SELECT
  });

  const response = await fetch(
    `${config.url}/rest/v1/author_payout_totals?${params.toString()}`,
    {
      headers: getSupabaseHeaders(config),
      priority: "low"
    }
  );

  if (!response.ok) {
    return null;
  }

  const rows = (await response.json()) as AuthorPayoutTotalsRow[];
  const row = rows.find(isValidTotalsRow);

  if (!row) {
    return null;
  }

  try {
    if (BigInt(row.total_author_wei) <= 0n) {
      return null;
    }
  } catch {
    return null;
  }

  return row;
};

export const fetchAuthorPayoutTotalsPage = async (
  offset: number,
  limit = AUTHOR_PAYOUT_TOTALS_PAGE_SIZE
): Promise<AuthorPayoutTotalsPageResult> => {
  const from = Math.max(0, offset);

  // Hover on the leaderboard link warms page 0; the mount-time read reuses it
  // while it is inside the freshness window instead of paying a second round
  // trip behind the route chunk.
  return withRouteDataCache(`authorPayoutTotals:${from}:${limit}`, async () => {
    const config = getSupabaseConfig();

    if (!config) {
      return { rows: [], totalCount: 0 };
    }

    const to = from + limit - 1;
    const params = new URLSearchParams({
      or: "(total_points.gt.0)",
      order: LEADERBOARD_ORDER,
      select: LEADERBOARD_SELECT
    });

    const response = await fetch(
      `${config.url}/rest/v1/leaderboard?${params.toString()}`,
      {
        headers: {
          ...getSupabaseHeaders(config),
          Prefer: "count=exact",
          Range: `${from}-${to}`
        }
      }
    );

    if (!response.ok) {
      return { rows: [], totalCount: 0 };
    }

    const rows = (await response.json()) as LeaderboardSnapshotRow[];

    return {
      rows: rows
        .filter(isValidLeaderboardSnapshotRow)
        .map(mapLeaderboardSnapshotRow)
        .filter(isValidTotalsRow),
      totalCount: parseContentRangeTotal(response.headers.get("content-range"))
    };
  });
};

export interface LeaderboardStats {
  participantCount: number;
  totalPoints: number;
}

export const fetchLeaderboardStats =
  async (): Promise<LeaderboardStats | null> =>
    withRouteDataCache("leaderboardStats", async () => {
      const config = getSupabaseConfig();

      if (!config) {
        return null;
      }

      const response = await fetch(
        `${config.url}/rest/v1/rpc/get_leaderboard_stats`,
        {
          body: "{}",
          headers: {
            ...getSupabaseHeaders(config),
            "Content-Type": "application/json"
          },
          method: "POST"
        }
      );

      if (!response.ok) {
        return null;
      }

      const payload = (await response.json()) as Array<{
        participant_count?: number | string;
        total_points?: number | string;
      }>;

      if (!Array.isArray(payload) || payload.length === 0) {
        return null;
      }

      const row = payload[0];
      const participantCount =
        typeof row.participant_count === "number"
          ? row.participant_count
          : Number.parseInt(String(row.participant_count ?? ""), 10);
      const totalPoints =
        typeof row.total_points === "number"
          ? row.total_points
          : Number.parseInt(String(row.total_points ?? ""), 10);

      if (!Number.isFinite(participantCount) || !Number.isFinite(totalPoints)) {
        return null;
      }

      return { participantCount, totalPoints };
    });

/**
 * The sidebar "your rank" card and the leaderboard page both read the viewer's
 * rank when they mount, which on /leaderboard is the same frame: one read is
 * shared while it is on the wire and for a few seconds after it lands.
 */
const RANK_READ_REUSE_MS = 5000;

interface RankRead {
  promise: Promise<AuthorPayoutTotalsRankedRow | null>;
  settledAt: number | null;
}

const rankReadsByAddress = new Map<string, RankRead>();

export const fetchAuthorPayoutTotalsRankByAddress = (
  address: string
): Promise<AuthorPayoutTotalsRankedRow | null> => {
  const key = address.trim().toLowerCase();
  const existing = key ? rankReadsByAddress.get(key) : undefined;

  if (
    existing &&
    (existing.settledAt === null ||
      Date.now() - existing.settledAt < RANK_READ_REUSE_MS)
  ) {
    return existing.promise;
  }

  const read: RankRead = {
    promise: requestAuthorPayoutTotalsRankByAddress(address),
    settledAt: null
  };

  if (key) {
    rankReadsByAddress.set(key, read);
  }

  read.promise.then(
    () => {
      read.settledAt = Date.now();
    },
    () => {
      if (rankReadsByAddress.get(key) === read) {
        rankReadsByAddress.delete(key);
      }
    }
  );

  return read.promise;
};

const requestAuthorPayoutTotalsRankByAddress = async (
  address: string
): Promise<AuthorPayoutTotalsRankedRow | null> => {
  const config = getSupabaseConfig();

  if (!config || !address.trim()) {
    return null;
  }

  const response = await fetch(
    `${config.url}/rest/v1/rpc/get_author_payout_totals_rank`,
    {
      body: JSON.stringify({ addr: address }),
      headers: {
        ...getSupabaseHeaders(config),
        "Content-Type": "application/json"
      },
      method: "POST"
    }
  );

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as AuthorPayoutTotalsRankedRow[];

  if (!Array.isArray(payload) || payload.length === 0) {
    return null;
  }

  const row = payload[0];
  const rankValue =
    typeof row.rank === "number"
      ? row.rank
      : typeof row.rank === "string"
        ? Number.parseInt(row.rank, 10)
        : Number.NaN;

  if (
    !Number.isFinite(rankValue) ||
    typeof row.payout_author_address !== "string" ||
    typeof row.total_author_wei !== "string"
  ) {
    return null;
  }

  return {
    ...row,
    rank: rankValue
  };
};
