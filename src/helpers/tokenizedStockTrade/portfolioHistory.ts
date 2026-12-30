import {
  stockHoldingAmountToNumber,
  stockHoldingShareCount,
  stockHoldingValueUsd
} from "@/helpers/tokenizedStockTrade/holdings";
import {
  buildStockPositionPnl,
  type StockPnlBook
} from "@/helpers/tokenizedStockTrade/stockPnl";
import type { StockHoldingRow } from "@/hooks/useStockHoldings";

export interface PortfolioCurve {
  changePercent: number | null;
  points: number[];
}

/**
 * Builds a weighted 7-day portfolio value curve directly from held rows'
 * `spark7d` arrays without making any extra network calls.
 */
export const buildPortfolio7dCurve = (
  holdings: readonly StockHoldingRow[]
): PortfolioCurve => {
  const heldWithSpark = holdings.filter(
    (row) => row.balance > 0n && (row.spark7d?.length ?? 0) >= 2
  );
  if (heldWithSpark.length === 0) {
    return { changePercent: null, points: [] };
  }

  const maxLen = Math.max(
    ...heldWithSpark.map((row) => row.spark7d?.length ?? 0)
  );
  if (maxLen < 2) {
    return { changePercent: null, points: [] };
  }

  const totals = new Array<number>(maxLen).fill(0);

  for (const row of heldWithSpark) {
    const shares = stockHoldingShareCount(row, row.multiplier);
    const spark = row.spark7d ?? [];
    if (!(shares > 0) || spark.length === 0) {
      continue;
    }

    // Right-align series to the latest point; pad earlier days with the first known price.
    const offset = maxLen - spark.length;
    for (let i = 0; i < maxLen; i += 1) {
      const price = i < offset ? spark[0] : spark[i - offset];
      if (Number.isFinite(price) && price > 0) {
        totals[i] += shares * price;
      }
    }
  }

  const first = totals[0];
  const last = totals[totals.length - 1];
  const changePercent =
    first > 0 && Number.isFinite(last) ? ((last - first) / first) * 100 : null;

  return { changePercent, points: totals };
};

const escapeCsvCell = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

export const buildPortfolioPositionsCsv = (
  positions: readonly StockHoldingRow[],
  books: Record<string, StockPnlBook> | undefined
): string => {
  const header = [
    "Symbol",
    "Name",
    "Contract",
    "Shares",
    "CurrentPriceUSD",
    "CurrentValueUSD",
    "AverageCostUSD",
    "TotalCostBasisUSD",
    "UnrealizedPnLUSD",
    "UnrealizedPnLPercent",
    "RealizedPnLUSD",
    "NetPnLUSD"
  ];

  const rows = positions.map((row) => {
    const shares = stockHoldingShareCount(row, row.multiplier);
    const valueUsd = stockHoldingValueUsd(row, row.price);
    const book = books?.[row.token.contractAddress.toLowerCase()];
    const pnl = book ? buildStockPositionPnl(row, book) : null;
    const heldQty = stockHoldingAmountToNumber(row);
    const matchedCost =
      book && pnl?.averageCostUsd != null
        ? Math.min(heldQty, book.qty) * pnl.averageCostUsd
        : null;
    const netPnl =
      pnl && (pnl.unrealizedUsd !== null || pnl.realizedUsd !== 0)
        ? (pnl.unrealizedUsd ?? 0) + pnl.realizedUsd
        : null;

    return [
      row.token.symbol,
      row.token.name,
      row.token.contractAddress,
      shares.toFixed(6),
      row.price !== null ? row.price.toFixed(4) : "",
      valueUsd !== null ? valueUsd.toFixed(2) : "",
      pnl?.averageCostUsd != null ? pnl.averageCostUsd.toFixed(4) : "",
      matchedCost !== null && matchedCost > 0 ? matchedCost.toFixed(2) : "",
      pnl?.unrealizedUsd != null ? pnl.unrealizedUsd.toFixed(2) : "",
      pnl?.unrealizedPercent != null ? pnl.unrealizedPercent.toFixed(2) : "",
      pnl ? pnl.realizedUsd.toFixed(2) : "",
      netPnl !== null ? netPnl.toFixed(2) : ""
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [header.join(","), ...rows].join("\n");
};
