import { PremiumTier, type PremiumTierValue } from "@/data/premium";
import { foldSearchText, scoreNameMatch } from "./searchResultRanking";

/**
 * One account ranking for every place people are looked up on Hey: the search
 * page, the search box, people pickers and @mention suggestions.
 *
 * Lens' own order is not good enough to show as is. Its username search is
 * typo-tolerant ("mert" returns "merert" and "merich"), it never looks at
 * display names, and "best match" puts empty look-alike handles ("josh_",
 * "joshe") above the people readers mean. So the order is:
 *
 * 1. a handle typed in full, then a display name typed in full;
 * 2. how well the text matches: the handle or a word of the name starts with
 *    it, then contains it, then a typo-tolerant hit from Lens last;
 * 3. within that, premium members first, Ultra then Pro then Basic;
 * 4. people the reader knows (this thread, recent, followed);
 * 5. popularity (followers, or Lens' account score);
 * 6. the order the candidates arrived in.
 */

export const AccountMatch = {
  /** Handle or name contains the query. */
  Contains: 1,
  /** Lens returned it, but neither handle nor name contains the query. */
  Loose: 2,
  /** Handle or name starts with the query, or a word of the name does. */
  Strong: 0
} as const;

export type AccountMatchValue =
  (typeof AccountMatch)[keyof typeof AccountMatch];

export interface AccountSearchFields {
  handle: string | null | undefined;
  name: string | null | undefined;
}

const SEPARATORS = /[\s_\-.·|/]+/g;

/** Query as account handles are compared: no `@`, no `lens/`, folded. */
export const foldAccountQuery = (query: string): string =>
  foldSearchText(
    query
      .trim()
      .replace(/^@+/, "")
      .replace(/^lens\//i, "")
  );

const compact = (value: string): string => value.replace(SEPARATORS, "");

/**
 * 2 when the handle is what was typed (`stani kulechov` and `@StaniKulechov`
 * both name `stanikulechov`), 1 when only the display name is, else 0. Many
 * people share a display name, so a handle typed in full wins.
 */
export const exactAccountMatchOf = (
  fields: AccountSearchFields,
  foldedQuery: string
): number => {
  if (!foldedQuery) {
    return 0;
  }

  const handle = foldSearchText(fields.handle ?? "");

  if (
    handle === foldedQuery ||
    // Only when the query has separators: "josh" must not equal "josh_".
    (handle !== "" &&
      compact(foldedQuery) !== foldedQuery &&
      compact(handle) === compact(foldedQuery))
  ) {
    return 2;
  }

  return foldSearchText(fields.name ?? "") === foldedQuery ? 1 : 0;
};

export const accountMatchOf = (
  fields: AccountSearchFields,
  foldedQuery: string
): AccountMatchValue => {
  if (!foldedQuery) {
    return AccountMatch.Strong;
  }

  const best = Math.max(
    scoreNameMatch(foldSearchText(fields.handle ?? ""), foldedQuery),
    scoreNameMatch(foldSearchText(fields.name ?? ""), foldedQuery),
    // "stanikul" finds "Stani Kulechov"; "josh stark" finds "joshstark".
    scoreNameMatch(
      compact(foldSearchText(fields.name ?? "")),
      compact(foldedQuery)
    ),
    scoreNameMatch(
      compact(foldSearchText(fields.handle ?? "")),
      compact(foldedQuery)
    )
  );

  if (best >= 2) {
    return AccountMatch.Strong;
  }

  return best === 1 ? AccountMatch.Contains : AccountMatch.Loose;
};

/** Below this, "contains" is noise: most names contain one or two letters. */
const CONTAINS_MIN_QUERY_LENGTH = 3;

/** Good enough to add a candidate Lens did not return. */
const isRealMatch = (match: AccountMatchValue, foldedQuery: string): boolean =>
  match === AccountMatch.Strong ||
  (match === AccountMatch.Contains &&
    foldedQuery.length >= CONTAINS_MIN_QUERY_LENGTH);

export interface RankAccountSearchOptions<T> {
  /** Lower is closer: thread 0, recent 1, followed 2, stranger 3. */
  affinityOf?: (item: T) => number;
  addressOf: (item: T) => string;
  fieldsOf: (item: T) => AccountSearchFields;
  /** Higher is more popular; unknown is 0. */
  popularityOf?: (item: T) => number | undefined;
  query: string;
  tierOf: (address: string) => PremiumTierValue;
}

export interface RankedAccount<T> {
  item: T;
  match: AccountMatchValue;
  tier: PremiumTierValue;
}

/**
 * Ranks and de-duplicates candidates (by address; the first copy wins, so put
 * the source with the most context first). Stable for equal keys.
 */
export const rankAccountSearch = <T>(
  items: readonly T[],
  {
    addressOf,
    affinityOf,
    fieldsOf,
    popularityOf,
    query,
    tierOf
  }: RankAccountSearchOptions<T>
): RankedAccount<T>[] => {
  const foldedQuery = foldAccountQuery(query);
  const seen = new Set<string>();
  const scored = [];

  for (const [index, item] of items.entries()) {
    const address = addressOf(item).toLowerCase();

    if (seen.has(address)) {
      continue;
    }

    seen.add(address);
    const fields = fieldsOf(item);
    const match = accountMatchOf(fields, foldedQuery);
    const tier = tierOf(address) ?? PremiumTier.NONE;

    scored.push({
      affinity: affinityOf?.(item) ?? 0,
      exact: exactAccountMatchOf(fields, foldedQuery),
      index,
      item,
      match,
      popularity: popularityOf?.(item) ?? 0,
      // A typo-tolerant hit is not lifted for being premium.
      premium: match === AccountMatch.Loose ? PremiumTier.NONE : tier,
      tier
    });
  }

  scored.sort(
    (left, right) =>
      right.exact - left.exact ||
      left.match - right.match ||
      right.premium - left.premium ||
      left.affinity - right.affinity ||
      right.popularity - left.popularity ||
      left.index - right.index
  );

  return scored.map(({ item, match, tier }) => ({ item, match, tier }));
};

interface SearchableAccount {
  address: string;
  metadata?: { name?: null | string } | null;
  username?: { localName?: null | string } | null;
}

export const accountSearchFields = (
  account: SearchableAccount
): AccountSearchFields => ({
  handle: account.username?.localName,
  name: account.metadata?.name
});

/** Candidates found outside Lens' search that really match the query. */
export const filterRealAccountMatches = <T extends SearchableAccount>(
  accounts: readonly T[],
  query: string
): T[] => {
  const foldedQuery = foldAccountQuery(query);

  if (!foldedQuery) {
    return [];
  }

  return accounts.filter((account) =>
    isRealMatch(
      accountMatchOf(accountSearchFields(account), foldedQuery),
      foldedQuery
    )
  );
};

/** `rankAccountSearch` for Lens account rows; Lens' page first, extras after. */
export const rankAccountResults = <T extends SearchableAccount>(
  accounts: readonly T[],
  {
    popularityOf,
    query,
    tierOf
  }: {
    popularityOf?: (address: string) => number;
    query: string;
    tierOf: (address: string) => PremiumTierValue;
  }
): T[] =>
  rankAccountSearch(accounts, {
    addressOf: (account) => account.address,
    fieldsOf: accountSearchFields,
    popularityOf: popularityOf
      ? (account) => popularityOf(account.address)
      : undefined,
    query,
    tierOf
  }).map(({ item }) => item);
