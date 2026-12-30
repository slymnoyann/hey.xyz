import {
  sortStockHoldingRows,
  sortStockHoldingRowsByLiquidity,
  stockHoldingValueUsd
} from "@/helpers/tokenizedStockTrade/holdings";
import { isRelayTradeEnabled } from "@/helpers/tokenizedStockTrade/relayTradeEnabled";
import {
  buildStockPositionPnl,
  type StockPnlBook
} from "@/helpers/tokenizedStockTrade/stockPnl";
import type { StockHoldingRow } from "@/hooks/useStockHoldings";
import type { TranslationKey } from "@/i18n/createTranslator";

export type StockListSort =
  | "change"
  | "liquidity"
  | "name"
  | "pnl"
  | "price"
  | "value";

/** In the order the menu lists them. */
export const STOCK_LIST_SORTS = [
  "value",
  "pnl",
  "liquidity",
  "change",
  "price",
  "name"
] as const satisfies readonly StockListSort[];

/**
 * Deepest pool first is shown as "popular": the companies the most money trades
 * in. The word for the pool itself told most readers nothing.
 */
export const STOCK_SORT_LABEL_KEYS: Record<StockListSort, TranslationKey> = {
  change: "stock.browse.sortChange",
  liquidity: "stock.browse.sortPopular",
  name: "stock.browse.sortName",
  pnl: "stock.browse.sortPnl",
  price: "stock.browse.sortPrice",
  value: "stock.browse.sortValue"
};

/**
 * The PnL figure the row prints. Past sales are left out: with them in, a row
 * showing a gain could sort among the biggest losses.
 */
const rowPnlUsd = (
  row: StockHoldingRow,
  books: Record<string, StockPnlBook> | undefined
): number => {
  if (!books) {
    return Number.NEGATIVE_INFINITY;
  }
  const book = books[row.token.contractAddress.toLowerCase()];
  if (!book) {
    return Number.NEGATIVE_INFINITY;
  }
  return (
    buildStockPositionPnl(row, book).unrealizedUsd ?? Number.NEGATIVE_INFINITY
  );
};

/** Whether a row has the figure a sort compares; the others always go last. */
export const hasSortFigure = (
  row: StockHoldingRow,
  sort: StockListSort,
  books?: Record<string, StockPnlBook>
): boolean => {
  switch (sort) {
    case "change":
      return row.change24h !== null;
    case "liquidity":
      return row.liquidityUsd !== null && row.liquidityUsd > 0;
    case "pnl":
      return Number.isFinite(rowPnlUsd(row, books));
    case "price":
      return row.price !== null;
    case "value":
      return row.balance > 0n && row.price !== null;
    default:
      return true;
  }
};

/**
 * "value" keeps the page's original ranking (held by value, then what can be
 * traded, then the rest); the other sorts are plain orders the reader asked for.
 */
export const sortRows = (
  rows: StockHoldingRow[],
  sort: StockListSort,
  locale: string,
  books?: Record<string, StockPnlBook>
): StockHoldingRow[] => {
  if (sort === "value") {
    return sortStockHoldingRows(rows, isRelayTradeEnabled());
  }

  if (sort === "pnl") {
    return rows.toSorted(
      (left, right) =>
        // `|| 0`: two unknowns subtract to NaN.
        rowPnlUsd(right, books) - rowPnlUsd(left, books) ||
        0 ||
        (stockHoldingValueUsd(right, right.price) ?? -1) -
          (stockHoldingValueUsd(left, left.price) ?? -1) ||
        left.token.name.localeCompare(right.token.name, locale)
    );
  }

  // Biggest move first in either direction would mix gainers and losers;
  // highest change first, rows with no history last, reads like a market list.
  if (sort === "change") {
    return rows.toSorted(
      (left, right) =>
        (right.change24h ?? Number.NEGATIVE_INFINITY) -
          (left.change24h ?? Number.NEGATIVE_INFINITY) ||
        left.token.name.localeCompare(right.token.name, locale)
    );
  }

  // Deepest pool first: where an order moves the price least. Rows without
  // known liquidity fall back to the reader's USD balance, then share count,
  // then alphabetical order.
  if (sort === "liquidity") {
    return sortStockHoldingRowsByLiquidity(rows, locale);
  }

  if (sort === "price") {
    return rows.toSorted(
      (left, right) =>
        (right.price ?? Number.NEGATIVE_INFINITY) -
          (left.price ?? Number.NEGATIVE_INFINITY) ||
        left.token.name.localeCompare(right.token.name, locale)
    );
  }

  return rows.toSorted((left, right) =>
    left.token.name.localeCompare(right.token.name, locale)
  );
};
