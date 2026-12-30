import type { CreatorAwardsMonth } from "@/data/creatorAwardsMonths";
import { isCreatorRewardsExcludedAddress } from "@/data/leaderboardExcludedAddresses";
import { ensureLeaderboardExclusionsLoaded } from "@/helpers/ensureLeaderboardExclusionsLoaded";
import { withRouteDataCache } from "@/helpers/navigation/routeDataCache";
import { fetchAllActivePremiumMembers } from "@/helpers/supabase/fetchActivePremiumMembers";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";

export interface AuthorPayoutLeaderboardRow {
  hub_wei: string;
  last_payout_at: string | null;
  payout_author_address: string;
  payout_count: number;
  rule_wei: string;
  total_author_wei: string;
  updated_at: string;
}

interface AuthorPayoutLeaderboardResult {
  rows: AuthorPayoutLeaderboardRow[];
  totalCount: number;
}

export const AUTHOR_PAYOUT_LEADERBOARD_TOP_N = 20;

/**
 * The whole month in one read (a few hundred small rows, the most PostgREST
 * returns at once). In pages of 50 the scan was one request after another, and
 * one more every fifty members: three on a phone by mid-month, up to twenty.
 */
const LEADERBOARD_SCAN_PAGE_SIZE = 1000;
const LEADERBOARD_SCAN_MAX_PAGES = 5;

const LEADERBOARD_TABLE_BY_MONTH: Record<CreatorAwardsMonth, string> = {
  august: "leaderboard_august",
  july: "leaderboard_july"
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

const isValidLeaderboardRow = (
  row: AuthorPayoutLeaderboardRow
): row is AuthorPayoutLeaderboardRow =>
  typeof row.payout_author_address === "string" &&
  typeof row.total_author_wei === "string";

const fetchLeaderboardMonthPage = async (
  month: CreatorAwardsMonth,
  from: number,
  to: number
): Promise<{
  /** Rows the server sent, before `isValidLeaderboardRow`. */
  receivedCount: number;
  rows: AuthorPayoutLeaderboardRow[];
  totalCount: number;
}> => {
  const config = getSupabaseConfig();

  if (!config) {
    return { receivedCount: 0, rows: [], totalCount: 0 };
  }

  const table = LEADERBOARD_TABLE_BY_MONTH[month];
  const params = new URLSearchParams({
    order:
      "total_author_wei_sort.desc,payout_count.desc,payout_author_address.asc",
    select:
      "payout_author_address,total_author_wei,hub_wei,rule_wei,payout_count,last_payout_at,updated_at"
  });

  const response = await fetch(
    `${config.url}/rest/v1/${table}?${params.toString()}`,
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
    return { receivedCount: 0, rows: [], totalCount: 0 };
  }

  const rows = (await response.json()) as AuthorPayoutLeaderboardRow[];

  return {
    receivedCount: rows.length,
    rows: rows.filter(isValidLeaderboardRow),
    totalCount: parseContentRangeTotal(response.headers.get("content-range"))
  };
};

export const fetchAuthorPayoutLeaderboardTop = async (
  month: CreatorAwardsMonth = "july"
): Promise<AuthorPayoutLeaderboardResult> =>
  withRouteDataCache(`authorPayoutTop:${month}`, async () => {
    const config = getSupabaseConfig();

    if (!config) {
      return { rows: [], totalCount: 0 };
    }

    const [activePremiumMembers] = await Promise.all([
      fetchAllActivePremiumMembers(),
      ensureLeaderboardExclusionsLoaded()
    ]);
    const activePremiumAddresses = new Set(
      activePremiumMembers.map((member) => member.address.toLowerCase())
    );

    if (activePremiumAddresses.size === 0) {
      return { rows: [], totalCount: 0 };
    }

    const topRows: AuthorPayoutLeaderboardRow[] = [];
    let eligibleTotal = 0;
    let from = 0;

    for (let page = 0; page < LEADERBOARD_SCAN_MAX_PAGES; page += 1) {
      const pageResult = await fetchLeaderboardMonthPage(
        month,
        from,
        from + LEADERBOARD_SCAN_PAGE_SIZE - 1
      );

      for (const row of pageResult.rows) {
        if (isCreatorRewardsExcludedAddress(row.payout_author_address)) {
          continue;
        }

        if (
          !activePremiumAddresses.has(row.payout_author_address.toLowerCase())
        ) {
          continue;
        }

        eligibleTotal += 1;

        if (topRows.length < AUTHOR_PAYOUT_LEADERBOARD_TOP_N) {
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
      rows: topRows,
      totalCount: eligibleTotal
    };
  });
