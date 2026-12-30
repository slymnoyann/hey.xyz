import { PremiumTier, type PremiumTierValue } from "@/data/premium";
import { buildActivePremiumMemberAddressSet } from "@/helpers/buildActivePremiumMemberAddressSet";
import { readSharedLists } from "@/helpers/sharedLists";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";

export interface ActivePremiumMemberRow {
  address: string;
  tier: number;
}

/** A tier that names a real plan; `NONE` is not a membership. */
type PaidPremiumTier = Exclude<PremiumTierValue, typeof PremiumTier.NONE>;

/**
 * Rows per request. The slice is taken with the `Range` header rather than a
 * `limit` parameter: `limit` would silently truncate the population, which is
 * the bug this module exists to avoid. 1000 is PostgREST's own default ceiling;
 * at 100 the ~580 members took six requests on every Discover visit.
 */
const PREMIUM_MEMBERS_PAGE_SIZE = 1000;
/**
 * A runaway guard, not a product cap. Nothing is meant to be left out, so the
 * walk normally ends when the host reports the total has been read; this only
 * stops a host that never reports one at all.
 */
const PREMIUM_MEMBERS_MAX_PAGES = 10;
/** Pages read at once after the first one reported the total. */
const PREMIUM_MEMBERS_PARALLEL_PAGES = 4;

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

const isActivePremiumMemberRow = (
  row: ActivePremiumMemberRow
): row is ActivePremiumMemberRow =>
  typeof row.address === "string" &&
  row.tier >= PremiumTier.BASIC &&
  row.tier <= PremiumTier.ENTERPRISE;

/** PostgREST tier filter: one plan, or every paid plan when none is given. */
const premiumTierFilter = (tier?: PaidPremiumTier): string =>
  tier === undefined ? `gte.${PremiumTier.BASIC}` : `eq.${tier}`;

const fetchPremiumMembersPage = async (
  from: number,
  to: number,
  tierFilter: string
): Promise<{
  ok: boolean;
  rows: ActivePremiumMemberRow[];
  totalCount: number;
}> => {
  const config = getSupabaseConfig();

  if (!config) {
    return { ok: false, rows: [], totalCount: 0 };
  }

  const params = new URLSearchParams({
    is_active: "eq.true",
    order: "tier.desc,synced_at.desc,address.asc",
    select: "address,tier",
    tier: tierFilter
  });

  try {
    const response = await fetch(
      `${config.url}/rest/v1/premium_members?${params.toString()}`,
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

    const rows = (await response.json()) as ActivePremiumMemberRow[];

    return {
      ok: true,
      rows: rows.filter(isActivePremiumMemberRow),
      totalCount: parseContentRangeTotal(response.headers.get("content-range"))
    };
  } catch {
    return { ok: false, rows: [], totalCount: 0 };
  }
};

/**
 * Home mounts eligibility + Connect suggestions (+ StrictMode) can ask for the
 * full member list in the same tick. Share one in-flight walk + a short TTL so
 * `premium_members` is not downloaded three times with identical params.
 */
const PREMIUM_MEMBERS_CACHE_TTL_MS = 60_000;

const premiumMembersInflight = new Map<
  string,
  Promise<{ ok: boolean; rows: ActivePremiumMemberRow[] }>
>();
const premiumMembersCache = new Map<
  string,
  { expiresAt: number; ok: boolean; rows: ActivePremiumMemberRow[] }
>();

/**
 * Every active paid member, read a page at a time, so the result is the whole
 * population rather than however many rows fitted in one response.
 *
 * A page that fails ends the walk but keeps the pages already read: callers turn
 * this into a suggestion list or a filter set, and a partial set is much closer
 * to the truth than an empty one. `ok` is what says the set is complete — a
 * caller that needs certainty has to check it.
 */
const readPremiumMemberRowsUncached = async (
  tierFilter: string
): Promise<{ ok: boolean; rows: ActivePremiumMemberRow[] }> => {
  const first = await fetchPremiumMembersPage(
    0,
    PREMIUM_MEMBERS_PAGE_SIZE - 1,
    tierFilter
  );

  if (!first.ok) {
    return { ok: false, rows: [] };
  }

  // A short page is the last one: the host has nothing more to give.
  if (first.rows.length < PREMIUM_MEMBERS_PAGE_SIZE) {
    return { ok: true, rows: first.rows };
  }

  if (first.totalCount <= 0) {
    return readRemainingPagesSequentially(tierFilter, first.rows);
  }

  // The first page carries the total, so the rest no longer depend on each
  // other. Measured on Discover: six sequential pages held the premium gate
  // (and the continuation behind it) ~2 s; a small pool reads them in ~0.7 s.
  const pageCount = Math.min(
    PREMIUM_MEMBERS_MAX_PAGES,
    Math.ceil(first.totalCount / PREMIUM_MEMBERS_PAGE_SIZE)
  );
  const pages: Array<{ ok: boolean; rows: ActivePremiumMemberRow[] }> = [first];
  let nextPage = 1;
  let firstFailedPage = Number.POSITIVE_INFINITY;

  const readNextPages = async (): Promise<void> => {
    while (nextPage < pageCount && nextPage < firstFailedPage) {
      const page = nextPage;
      nextPage += 1;
      const from = page * PREMIUM_MEMBERS_PAGE_SIZE;
      const result = await fetchPremiumMembersPage(
        from,
        from + PREMIUM_MEMBERS_PAGE_SIZE - 1,
        tierFilter
      );

      pages[page] = result;

      if (!result.ok) {
        firstFailedPage = Math.min(firstFailedPage, page);
      }
    }
  };

  await Promise.all(
    Array.from(
      { length: Math.min(PREMIUM_MEMBERS_PARALLEL_PAGES, pageCount - 1) },
      readNextPages
    )
  );

  // Assemble in page order with the sequential walk's rules: the first failed
  // page ends the read (keeping what came before it), a short page ends it.
  const collected: ActivePremiumMemberRow[] = [];

  for (let page = 0; page < pageCount; page += 1) {
    const result = pages[page];

    if (!result?.ok) {
      return { ok: false, rows: collected };
    }

    collected.push(...result.rows);

    if (result.rows.length < PREMIUM_MEMBERS_PAGE_SIZE) {
      break;
    }
  }

  return { ok: true, rows: collected };
};

/** Fallback for a host that does not report a total: walk one page at a time. */
const readRemainingPagesSequentially = async (
  tierFilter: string,
  firstRows: ActivePremiumMemberRow[]
): Promise<{ ok: boolean; rows: ActivePremiumMemberRow[] }> => {
  const collected: ActivePremiumMemberRow[] = [...firstRows];

  for (let page = 1; page < PREMIUM_MEMBERS_MAX_PAGES; page += 1) {
    const from = page * PREMIUM_MEMBERS_PAGE_SIZE;
    const to = from + PREMIUM_MEMBERS_PAGE_SIZE - 1;
    const pageResult = await fetchPremiumMembersPage(from, to, tierFilter);

    if (!pageResult.ok) {
      return { ok: false, rows: collected };
    }

    collected.push(...pageResult.rows);

    if (pageResult.rows.length < PREMIUM_MEMBERS_PAGE_SIZE) {
      break;
    }
  }

  return { ok: true, rows: collected };
};

/** The members from the shared file, in the same order the table is read. */
const readSharedMemberRows = async (
  tierFilter: string
): Promise<{ ok: boolean; rows: ActivePremiumMemberRow[] } | null> => {
  const lists = await readSharedLists();

  if (!lists) {
    return null;
  }

  return {
    ok: true,
    rows: lists.members
      .filter(isActivePremiumMemberRow)
      .filter(
        ({ tier }) =>
          tierFilter === premiumTierFilter() || tierFilter === `eq.${tier}`
      )
      .map(({ address, tier }) => ({ address, tier }))
  };
};

const readPremiumMemberRows = async (
  tierFilter: string
): Promise<{ ok: boolean; rows: ActivePremiumMemberRow[] }> => {
  const cached = premiumMembersCache.get(tierFilter);

  if (cached && cached.expiresAt > Date.now()) {
    return { ok: cached.ok, rows: cached.rows };
  }

  const inflight = premiumMembersInflight.get(tierFilter);

  if (inflight) {
    return inflight;
  }

  const request = readSharedMemberRows(tierFilter)
    .then((shared) => shared ?? readPremiumMemberRowsUncached(tierFilter))
    .then((result) => {
      premiumMembersCache.set(tierFilter, {
        expiresAt: Date.now() + PREMIUM_MEMBERS_CACHE_TTL_MS,
        ok: result.ok,
        rows: result.rows
      });
      return result;
    })
    .finally(() => {
      premiumMembersInflight.delete(tierFilter);
    });

  premiumMembersInflight.set(tierFilter, request);
  return request;
};

/** Test seam: drop memoised walks between cases. */
export const resetActivePremiumMembersCacheForTests = (): void => {
  premiumMembersInflight.clear();
  premiumMembersCache.clear();
};

export const fetchAllActivePremiumMembers = async (): Promise<
  ActivePremiumMemberRow[]
> => (await readPremiumMemberRows(premiumTierFilter())).rows;

/**
 * Every active member of one tier, for the surfaces that are tier-specific
 * rather than a mix — the search suggestion row only ever offers Ultra.
 */
export const fetchAllPremiumMembersByTier = async (
  tier: PaidPremiumTier
): Promise<ActivePremiumMemberRow[]> =>
  (await readPremiumMemberRows(premiumTierFilter(tier))).rows;

export const fetchActivePremiumMemberAddressSet = async (): Promise<{
  addresses: Set<string>;
  ok: boolean;
}> => {
  const result = await readPremiumMemberRows(premiumTierFilter());

  if (!result.ok) {
    return { addresses: new Set<string>(), ok: false };
  }

  return {
    addresses: buildActivePremiumMemberAddressSet(result.rows),
    ok: true
  };
};
