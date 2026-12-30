import { isHpLeaderboardExcludedAddress } from "@/data/leaderboardExcludedAddresses";
import { LEADERBOARD_USER_REWARDS_TOP_N } from "@/data/leaderboardUserRewards";
import {
  getDefaultUserRewardsMonth,
  getUserRewardsMonthStartUtc,
  USER_REWARDS_TABLE_BY_MONTH,
  type UserRewardsMonth
} from "@/data/userRewardsMonths";
import { ensureLeaderboardExclusionsLoaded } from "@/helpers/ensureLeaderboardExclusionsLoaded";
import { withRouteDataCache } from "@/helpers/navigation/routeDataCache";
import { fetchAllActivePremiumMembers } from "@/helpers/supabase/fetchActivePremiumMembers";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";

export interface UserRewardsRow {
  account_address: string;
  gho_hp: number;
  interaction_hp: number;
  referral_hp: number;
  total_author_wei: string;
  total_points: number;
  updated_at?: string;
}

export interface UserRewardsMemberRank {
  rank: number;
  total_points: number;
}

interface UserRewardsResult {
  ranksByAddress: Record<string, UserRewardsMemberRank>;
  rows: UserRewardsRow[];
  totalCount: number;
}

/**
 * The whole month in one read (a few hundred small rows, the most PostgREST
 * returns at once). In pages of 50 the scan was one request after another, and
 * one more every fifty members: three on a phone by mid-month, up to twenty.
 */
const LEADERBOARD_SCAN_PAGE_SIZE = 1000;
const LEADERBOARD_SCAN_MAX_PAGES = 5;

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

const parseHp = (value: number | string | undefined): number => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return 0;
};

const isValidRow = (row: UserRewardsRow): boolean =>
  typeof row.account_address === "string" && row.account_address.length > 0;

const mapRow = (row: Record<string, unknown>): UserRewardsRow => ({
  account_address: String(row.account_address),
  gho_hp: parseHp(row.gho_hp as number | string | undefined),
  interaction_hp: parseHp(row.interaction_hp as number | string | undefined),
  referral_hp: parseHp(row.referral_hp as number | string | undefined),
  total_author_wei:
    typeof row.total_author_wei === "string" ? row.total_author_wei : "0",
  total_points: parseHp(row.total_points as number | string | undefined),
  updated_at: typeof row.updated_at === "string" ? row.updated_at : undefined
});

const fetchUserRewardsPage = async (
  month: UserRewardsMonth,
  from: number,
  to: number
): Promise<{
  /** Rows the server sent, before `isValidRow`. */
  receivedCount: number;
  rows: UserRewardsRow[];
  totalCount: number;
}> => {
  const config = getSupabaseConfig();

  if (!config) {
    return { receivedCount: 0, rows: [], totalCount: 0 };
  }

  const params = new URLSearchParams({
    order: "total_points.desc,account_address.asc",
    select:
      "account_address,gho_hp,interaction_hp,referral_hp,total_points,total_author_wei,updated_at"
  });

  const response = await fetch(
    `${config.url}/rest/v1/${USER_REWARDS_TABLE_BY_MONTH[month]}?${params.toString()}`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${config.anonKey}`,
        apikey: config.anonKey,
        Prefer: "count=exact",
        Range: `${from}-${to}`
      }
    }
  );

  if (!response.ok) {
    throw new Error(
      `User rewards leaderboard request failed (${response.status})`
    );
  }

  const rawRows = (await response.json()) as Record<string, unknown>[];

  return {
    receivedCount: rawRows.length,
    rows: rawRows.map(mapRow).filter(isValidRow),
    totalCount: parseContentRangeTotal(response.headers.get("content-range"))
  };
};

export const fetchUserRewardsTop = async (
  month: UserRewardsMonth = getDefaultUserRewardsMonth()
): Promise<UserRewardsResult> =>
  withRouteDataCache(`userRewardsTop:${month}`, async () => {
    const config = getSupabaseConfig();

    if (!config || Date.now() < getUserRewardsMonthStartUtc(month)) {
      return { ranksByAddress: {}, rows: [], totalCount: 0 };
    }

    const [activePremiumMembers] = await Promise.all([
      fetchAllActivePremiumMembers(),
      ensureLeaderboardExclusionsLoaded()
    ]);
    const activePremiumAddresses = new Set(
      activePremiumMembers.map((member) => member.address.toLowerCase())
    );

    if (activePremiumAddresses.size === 0) {
      return { ranksByAddress: {}, rows: [], totalCount: 0 };
    }

    const topRows: UserRewardsRow[] = [];
    const ranksByAddress: Record<string, UserRewardsMemberRank> = {};
    let eligibleTotal = 0;
    let from = 0;

    for (let page = 0; page < LEADERBOARD_SCAN_MAX_PAGES; page += 1) {
      const pageResult = await fetchUserRewardsPage(
        month,
        from,
        from + LEADERBOARD_SCAN_PAGE_SIZE - 1
      );

      for (const row of pageResult.rows) {
        if (isHpLeaderboardExcludedAddress(row.account_address)) {
          continue;
        }

        const normalizedAddress = row.account_address.toLowerCase();

        if (!activePremiumAddresses.has(normalizedAddress)) {
          continue;
        }

        eligibleTotal += 1;
        ranksByAddress[normalizedAddress] = {
          rank: eligibleTotal,
          total_points: row.total_points
        };

        if (topRows.length < LEADERBOARD_USER_REWARDS_TOP_N) {
          topRows.push(row);
        }
      }

      // Counted, not assumed: a server may cap a page below what was asked.
      from += pageResult.receivedCount;

      if (pageResult.receivedCount === 0 || from >= pageResult.totalCount) {
        break;
      }
    }

    return {
      ranksByAddress,
      rows: topRows,
      totalCount: eligibleTotal
    };
  });
