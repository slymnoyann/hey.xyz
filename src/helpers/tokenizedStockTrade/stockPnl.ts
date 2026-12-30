import { stockHoldingAmountToNumber } from "@/helpers/tokenizedStockTrade/holdings";

/** One contract's tracked book, as the stock-pnl function answers it. */
export interface StockPnlBook {
  boughtUsd: number;
  costUsd: number;
  fillCount: number;
  qty: number;
  realizedUsd: number;
  soldUsd: number;
  symbol: string;
}

export interface StockPnlResponse {
  complete: boolean;
  /** Keyed by lowercase contract address. */
  positions: Record<string, StockPnlBook>;
  /** The stored answer was sent first; new blocks are being read now. */
  refreshing?: boolean;
  scanError: "budget" | "scan-failed" | "scan-unavailable" | null;
  scannedToBlock: string | null;
}

export interface StockPositionPnl {
  /** Average cost of the tracked open shares, per share. */
  averageCostUsd: number | null;
  realizedUsd: number;
  /** PnL on the held shares that have a tracked cost, at the live price. */
  unrealizedUsd: number | null;
  unrealizedPercent: number | null;
  /** Held shares with no tracked cost (bought elsewhere, gifted). */
  untrackedQty: number;
}

export interface StockPortfolioPnl {
  netUsd: number;
  realizedUsd: number;
  unrealizedUsd: number;
  /** Cost of the held shares that unrealizedUsd is measured against. */
  trackedCostUsd: number;
  /** Held positions with at least some shares of unknown cost. */
  untrackedCount: number;
}

interface PnlHolding {
  balance: bigint;
  decimals: number;
  price: number | null;
  token: { contractAddress: string };
}

/**
 * Live PnL for one holding. The book's open quantity can differ from the
 * wallet balance (shares sent in or out without a trade), so only the overlap
 * is priced against cost; the rest is reported as untracked, never as profit.
 */
export const buildStockPositionPnl = (
  holding: PnlHolding,
  book: StockPnlBook | undefined
): StockPositionPnl => {
  const heldQty = stockHoldingAmountToNumber(holding);
  const realizedUsd = book?.realizedUsd ?? 0;

  if (!book || !(book.qty > 0) || !(book.costUsd > 0)) {
    return {
      averageCostUsd: null,
      realizedUsd,
      unrealizedPercent: null,
      unrealizedUsd: null,
      untrackedQty: heldQty
    };
  }

  const averageCostUsd = book.costUsd / book.qty;
  const matchedQty = Math.min(heldQty, book.qty);
  const untrackedQty = Math.max(0, heldQty - matchedQty);

  if (holding.price === null || !(matchedQty > 0)) {
    return {
      averageCostUsd,
      realizedUsd,
      unrealizedPercent: null,
      unrealizedUsd: null,
      untrackedQty
    };
  }

  const matchedCost = matchedQty * averageCostUsd;
  const unrealizedUsd = matchedQty * holding.price - matchedCost;

  return {
    averageCostUsd,
    realizedUsd,
    unrealizedPercent: (unrealizedUsd / matchedCost) * 100,
    unrealizedUsd,
    untrackedQty
  };
};

/**
 * Portfolio totals: unrealized over held positions, realized over every book
 * — a position sold to zero still contributes the profit it took. Null when
 * the history holds no trade at all.
 */
export const buildStockPortfolioPnl = (
  holdings: readonly PnlHolding[],
  books: Record<string, StockPnlBook>
): StockPortfolioPnl | null => {
  if (Object.keys(books).length === 0) {
    return null;
  }

  let unrealizedUsd = 0;
  let trackedCostUsd = 0;
  let untrackedCount = 0;

  for (const holding of holdings) {
    if (holding.balance <= 0n) {
      continue;
    }

    const book = books[holding.token.contractAddress.toLowerCase()];
    const pnl = buildStockPositionPnl(holding, book);

    if (pnl.untrackedQty > 1e-9) {
      untrackedCount += 1;
    }

    if (pnl.unrealizedUsd !== null && pnl.averageCostUsd !== null) {
      unrealizedUsd += pnl.unrealizedUsd;
      trackedCostUsd +=
        Math.min(stockHoldingAmountToNumber(holding), book?.qty ?? 0) *
        pnl.averageCostUsd;
    }
  }

  const realizedUsd = Object.values(books).reduce(
    (sum, book) => sum + book.realizedUsd,
    0
  );

  return {
    netUsd: realizedUsd + unrealizedUsd,
    realizedUsd,
    trackedCostUsd,
    unrealizedUsd,
    untrackedCount
  };
};

export interface StockPnlShareStats {
  /** Net PnL over everything put in: held cost plus the cost of what was sold. */
  returnPercent: number | null;
  unrealizedPercent: number | null;
  /** Profit taken against the cost of the shares sold. */
  realizedPercent: number | null;
  /** The held position up the most against its cost. */
  best: { percent: number; symbol: string } | null;
}

const percentOf = (value: number, base: number): number | null =>
  base > 0.005 ? (value / base) * 100 : null;

/**
 * The percentages a shared PnL card leads with. Trading apps put the return
 * first and the dollar figure second, and let it be shared without amounts.
 */
export const buildStockPnlShareStats = (
  holdings: readonly (PnlHolding & { token: { symbol: string } })[],
  books: Record<string, StockPnlBook>,
  pnl: StockPortfolioPnl
): StockPnlShareStats => {
  const soldCostUsd = Object.values(books).reduce(
    (sum, book) => sum + Math.max(0, book.soldUsd - book.realizedUsd),
    0
  );
  let best: StockPnlShareStats["best"] = null;

  for (const holding of holdings) {
    if (holding.balance <= 0n) {
      continue;
    }

    const position = buildStockPositionPnl(
      holding,
      books[holding.token.contractAddress.toLowerCase()]
    );

    if (
      position.unrealizedPercent !== null &&
      Number.isFinite(position.unrealizedPercent) &&
      (best === null || position.unrealizedPercent > best.percent)
    ) {
      best = {
        percent: position.unrealizedPercent,
        symbol: holding.token.symbol
      };
    }
  }

  return {
    best,
    realizedPercent: percentOf(pnl.realizedUsd, soldCostUsd),
    returnPercent: percentOf(pnl.netUsd, pnl.trackedCostUsd + soldCostUsd),
    unrealizedPercent: percentOf(pnl.unrealizedUsd, pnl.trackedCostUsd)
  };
};
