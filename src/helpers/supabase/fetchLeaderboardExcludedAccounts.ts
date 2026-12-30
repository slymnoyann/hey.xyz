import type { LeaderboardExcludedAccount } from "@/helpers/leaderboardExclusionSnapshot";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";

interface LeaderboardExcludedAccountRow {
  address: string;
  exclude_connect?: boolean | null;
  exclude_hp?: boolean | null;
  exclude_rewards?: boolean | null;
  local_name: string;
}

interface FetchLeaderboardExcludedAccountsResult {
  accounts: LeaderboardExcludedAccount[];
  ok: boolean;
}

const PAGE_SIZE = 1000;
const MAX_PAGES = 20;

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

const isExcludedAccountRow = (
  row: LeaderboardExcludedAccountRow
): row is LeaderboardExcludedAccountRow =>
  typeof row.address === "string" &&
  row.address.length > 0 &&
  typeof row.local_name === "string";

const toExcludedAccount = (
  row: LeaderboardExcludedAccountRow
): LeaderboardExcludedAccount => ({
  address: row.address,
  excludeConnect: row.exclude_connect ?? true,
  excludeHp: row.exclude_hp ?? true,
  excludeRewards: row.exclude_rewards ?? true,
  localName: row.local_name
});

const fetchExcludedAccountsPage = async (
  from: number,
  to: number
): Promise<{
  ok: boolean;
  rows: LeaderboardExcludedAccount[];
  totalCount: number;
}> => {
  const config = getSupabaseConfig();

  if (!config) {
    return { ok: false, rows: [], totalCount: 0 };
  }

  const params = new URLSearchParams({
    order: "local_name.asc",
    select: "local_name,address,exclude_rewards,exclude_hp,exclude_connect"
  });

  try {
    const response = await fetch(
      `${config.url}/rest/v1/leaderboard_excluded_accounts?${params.toString()}`,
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
      return { ok: false, rows: [], totalCount: 0 };
    }

    const rows = (await response.json()) as LeaderboardExcludedAccountRow[];

    return {
      ok: true,
      rows: rows.filter(isExcludedAccountRow).map(toExcludedAccount),
      totalCount: parseContentRangeTotal(response.headers.get("content-range"))
    };
  } catch {
    return { ok: false, rows: [], totalCount: 0 };
  }
};

export const fetchLeaderboardExcludedAccounts =
  async (): Promise<FetchLeaderboardExcludedAccountsResult> => {
    const collected: LeaderboardExcludedAccount[] = [];
    let totalCount = 0;

    for (let page = 0; page < MAX_PAGES; page += 1) {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const pageResult = await fetchExcludedAccountsPage(from, to);

      if (!pageResult.ok) {
        return { accounts: [], ok: false };
      }

      if (page === 0) {
        totalCount = pageResult.totalCount;
      }

      if (pageResult.rows.length === 0) {
        break;
      }

      collected.push(...pageResult.rows);

      if (pageResult.rows.length < PAGE_SIZE) {
        break;
      }

      if (totalCount > 0 && to + 1 >= totalCount) {
        break;
      }
    }

    return { accounts: collected, ok: true };
  };
