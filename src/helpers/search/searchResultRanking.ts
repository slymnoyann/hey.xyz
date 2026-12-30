import { listSuggestedGroupCatalogAddresses } from "@/data/suggestedGroupCatalog";
import {
  resolveSuggestedGroupCopy,
  SUGGESTED_GROUP_COPY_BY_LOCALE
} from "@/i18n/suggestedGroupCatalog";
import type { Locale } from "@/i18n/types";

/**
 * Case- and accent-insensitive form used to compare search text with names:
 * "Fotoğraf", "FOTOGRAF" and "fotograf" fold to the same string, and the
 * Turkish dotless "ı" matches "i".
 */
export const foldSearchText = (value: string, locale?: string): string =>
  value
    .toLocaleLowerCase(locale)
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/ı/g, "i")
    .trim();

/**
 * How well `name` matches `query` (both folded): 4 exact, 3 prefix, 2 a word
 * starts with it, 1 contained anywhere, 0 no match.
 */
export const scoreNameMatch = (name: string, query: string): number => {
  if (!name || !query) {
    return 0;
  }

  if (name === query) {
    return 4;
  }

  if (name.startsWith(query)) {
    return 3;
  }

  if (name.split(/[\s_\-.·|/]+/).some((word) => word.startsWith(query))) {
    return 2;
  }

  return name.includes(query) ? 1 : 0;
};

/**
 * Stable re-rank: items whose name matches the query better come first, the
 * preferred ones first among equals, and after that the server's order is kept.
 * The group search API only offers "latest first", so an exact "Crypto"
 * community could sit below ten newer groups that merely mention the word in
 * their description.
 */
export const rankByNameMatch = <T>(
  items: readonly T[],
  query: string,
  names: (item: T) => readonly (string | null | undefined)[],
  locale?: string,
  isPreferred?: (item: T) => boolean
): T[] => {
  const folded = foldSearchText(query, locale);

  if (!folded) {
    return [...items];
  }

  return items
    .map((item, index) => ({
      index,
      item,
      preferred: isPreferred?.(item) ? 1 : 0,
      score: Math.max(
        0,
        ...names(item).map((name) =>
          scoreNameMatch(foldSearchText(name ?? "", locale), folded)
        )
      )
    }))
    .sort(
      (a, b) =>
        b.score - a.score || b.preferred - a.preferred || a.index - b.index
    )
    .map(({ item }) => item);
};

/** Every name a catalog community is known by: this locale's and English. */
export const catalogGroupNames = (address: string, locale: Locale): string[] =>
  [
    resolveSuggestedGroupCopy(address, locale)?.name,
    resolveSuggestedGroupCopy(address, "en")?.name
  ].filter((name): name is string => Boolean(name));

/**
 * Catalog communities whose localized or English name matches the query. The
 * API searches the on-chain (English) name only, so "Kripto", "Haberler" or
 * "Yapay Zeka" found nothing even though those communities exist.
 */
export const findCatalogGroupAddresses = (
  query: string,
  locale: Locale,
  limit = 5
): string[] => {
  const folded = foldSearchText(query, locale);

  if (folded.length < 3 || !SUGGESTED_GROUP_COPY_BY_LOCALE[locale]) {
    return [];
  }

  return listSuggestedGroupCatalogAddresses()
    .map((address, index) => ({
      address,
      index,
      score: Math.max(
        0,
        ...catalogGroupNames(address, locale).map((name) =>
          scoreNameMatch(foldSearchText(name, locale), folded)
        )
      )
    }))
    .filter((entry) => entry.score >= 2)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.address);
};

/**
 * While the next query is in flight, the previous query's results that still
 * match it are shown instead of a skeleton: typing "cr" → "cry" keeps the
 * matching rows on screen and the list fills in when the answer lands.
 */
export const refinePreviousResults = <T>(
  previous: readonly T[] | undefined,
  query: string,
  names: (item: T) => readonly (string | null | undefined)[],
  locale?: string
): T[] => {
  const folded = foldSearchText(query, locale);

  if (!previous?.length || !folded) {
    return [];
  }

  return previous.filter((item) =>
    names(item).some((name) =>
      foldSearchText(name ?? "", locale).includes(folded)
    )
  );
};
