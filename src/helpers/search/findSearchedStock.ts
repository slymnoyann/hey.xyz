import type { TokenizedStockCatalogToken } from "@/helpers/tokenizedStocks";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";

type SearchedStock = Pick<
  TokenizedStockCatalogToken,
  "liquidityUsd" | "name" | "symbol" | "ticker"
>;

const TICKER_MIN_LENGTH = 2;
const NAME_MIN_LENGTH = 3;

/**
 * The stock somebody means by "tesla", "TSLA" or "$tsla", if they mean one.
 * The ticker counts in full only; a company's name from its first letters on,
 * the most traded first, so that "app" finds Apple and not an app.
 */
export const findSearchedStock = <Token extends SearchedStock>(
  tokens: readonly Token[],
  query: string
): Token | null => {
  const isCashtag = query.trim().startsWith("$");
  const needle = query.trim().replace(/^\$+/, "").toLowerCase();

  if (needle.length < (isCashtag ? 1 : TICKER_MIN_LENGTH)) {
    return null;
  }

  const byTicker = tokens.find(
    ({ symbol, ticker }) =>
      ticker.toLowerCase() === needle || symbol.toLowerCase() === needle
  );

  if (byTicker || isCashtag || needle.length < NAME_MIN_LENGTH) {
    return byTicker ?? null;
  }

  const named = tokens.filter(({ name }) =>
    spokenCompanyName(name).toLowerCase().startsWith(needle)
  );

  return (
    named.find(
      ({ name }) => spokenCompanyName(name).toLowerCase() === needle
    ) ??
    named.toSorted(
      (left, right) => (right.liquidityUsd ?? 0) - (left.liquidityUsd ?? 0)
    )[0] ??
    null
  );
};
