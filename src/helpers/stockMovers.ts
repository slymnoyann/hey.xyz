import type { TokenizedStockCatalogToken } from "@/helpers/tokenizedStocks";

/**
 * Today's biggest moves, up or down, among what can be bought here: a move
 * nobody can act on is only noise, and the largest of them are always there.
 */
export const pickStockMovers = <
  T extends Pick<
    TokenizedStockCatalogToken,
    "change24h" | "symbol" | "ticker" | "tradable"
  >
>(
  tokens: readonly T[],
  count: number,
  /** The stock whose page this is; it need not recommend itself. */
  currentSymbol?: string
): T[] => {
  const current = currentSymbol?.replace(/^\$/, "").toLowerCase();

  return tokens
    .filter(
      (token) =>
        token.tradable &&
        token.change24h &&
        token.symbol.toLowerCase() !== current &&
        token.ticker.toLowerCase() !== current
    )
    .toSorted(
      (left, right) =>
        Math.abs(right.change24h ?? 0) - Math.abs(left.change24h ?? 0)
    )
    .slice(0, count);
};
