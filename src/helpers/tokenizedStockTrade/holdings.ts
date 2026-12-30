import { unitsToNumber } from "@/helpers/unitsToNumber";

/**
 * Every Base tokenized-stock token lists at eight decimals (they mirror the
 * per-share price precision). It is only a fallback for zero-balance rows,
 * whose amount formats as "0" regardless of scale, so the value never reaches
 * a display; a held row always carries the decimals read from the contract.
 */
export const STOCK_TOKEN_DEFAULT_DECIMALS = 8;

export interface StockHoldingToken {
  contractAddress: string;
  iconUrl: string | null;
  name: string;
  symbol: string;
}

export interface StockHolding {
  balance: bigint;
  decimals: number;
  token: StockHoldingToken;
}

/** Quantity and scale, the only inputs an amount or a value needs. */
export interface StockHoldingAmount {
  balance: bigint;
  decimals: number;
}

/**
 * The whole catalog as zero-balance rows, for a reader with no wallet to read.
 *
 * A visitor still gets the point of the page — every tokenized stock, its name
 * and its price — so the list can be browsed and searched before signing in.
 * Balances are what needs a wallet, so only the balance read is skipped.
 */
export const buildCatalogOnlyHoldings = (
  tokens: StockHoldingToken[]
): StockHolding[] =>
  tokens.map((token) => ({
    balance: 0n,
    decimals: STOCK_TOKEN_DEFAULT_DECIMALS,
    token
  }));

/** Share quantity as a plain number, ready for locale-aware formatting. */
export const stockHoldingAmountToNumber = (
  holding: StockHoldingAmount
): number => unitsToNumber(holding.balance, holding.decimals);

/**
 * The B20 UI multiplier (ERC-8056) as a usable factor: 1 when the catalog
 * omits it, which it does for every token whose multiplier is still 1.
 */
export const normalizeStockMultiplier = (
  multiplier: number | null | undefined
): number =>
  typeof multiplier === "number" &&
  Number.isFinite(multiplier) &&
  multiplier > 0
    ? multiplier
    : 1;

/**
 * Underlying share equivalents of a holding, for display only.
 *
 * B20 tokenized stocks do not rebase: a split or reinvested dividend leaves
 * `balanceOf` alone and moves the multiplier instead, so one token is not one
 * share (SNDKc's multiplier is 8). This is the client side of `balanceOfUI`.
 * Valuation, cost basis and P&L stay in raw token units against the per-token
 * price; only the "N shares" figure goes through here.
 */
export const stockHoldingShareCount = (
  holding: StockHoldingAmount,
  multiplier: number | null | undefined
): number =>
  stockHoldingAmountToNumber(holding) * normalizeStockMultiplier(multiplier);

/** Market value in USD, or null when Coinbase publishes no price. */
export const stockHoldingValueUsd = (
  holding: StockHoldingAmount,
  price: number | null
): number | null => {
  if (price === null) {
    return null;
  }

  return stockHoldingAmountToNumber(holding) * price;
};

/**
 * Cents one row prints, so a list of them adds up to the same figure the total
 * shows. Summing raw floats and rounding once is arithmetically tighter but
 * produces a total that disagrees with the rows a user can add up themselves —
 * 57 positions were two cents off on screen.
 *
 * Uses the same two-decimal formatter the rows do, rather than `Math.round`
 * arithmetic: Intl rounds the exact binary value (1.005 prints as 1.00), so only
 * asking it keeps the two numbers in step.
 */
const USD_CENTS_FORMATTER = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
  useGrouping: false
});

export const roundUsdToCents = (value: number): number => {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Number(USD_CENTS_FORMATTER.format(value));
};

/** Sum of the cents-rounded values of a priced row list. */
export const sumRoundedUsdValues = (
  values: readonly (number | null)[]
): number => {
  let total = 0;

  for (const value of values) {
    if (value === null || !Number.isFinite(value)) {
      continue;
    }

    total += roundUsdToCents(value);
  }

  return roundUsdToCents(total);
};

/** One held position and the mark value the card prints for it. */
export interface PortfolioHoldingView<T> {
  holding: T;
  valueUsd: number | null;
}

export interface PortfolioHoldingSummary<T> {
  rows: PortfolioHoldingView<T>[];
  totalValueUsd: number;
  /** Positions the card could not value, so the total is short by them. */
  unpricedCount: number;
}

/**
 * Held positions, largest mark value first, plus the figure the card headlines.
 *
 * The total is the sum of the cents the rows print, not one rounding of the raw
 * floats, so a reader adding the column up lands on the headline. A position
 * with no price is kept in the list (it is still held) but cannot enter the
 * total, which is why the count is reported alongside it.
 */
export const summarizePortfolioHoldings = <
  T extends StockHoldingAmount & { price: number | null }
>(
  holdings: readonly T[]
): PortfolioHoldingSummary<T> => {
  const rows: PortfolioHoldingView<T>[] = [];

  for (const holding of holdings) {
    if (!(stockHoldingAmountToNumber(holding) > 0)) {
      continue;
    }

    rows.push({
      holding,
      valueUsd: stockHoldingValueUsd(holding, holding.price)
    });
  }

  rows.sort((left, right) => (right.valueUsd ?? -1) - (left.valueUsd ?? -1));

  return {
    rows,
    totalValueUsd: sumRoundedUsdValues(rows.map((row) => row.valueUsd)),
    unpricedCount: rows.filter((row) => row.valueUsd === null).length
  };
};

/** What the wallet list needs to order a row; kept minimal so the sort stays pure. */
export interface SortableStockHoldingRow extends StockHoldingAmount {
  price: number | null;
  token: { name: string };
  /** TRANSFER is paused, so the row cannot start a buy either. */
  transferPaused?: boolean;
}

/**
 * Three groups, in this order:
 *
 * 1. Held — the wallet's own positions, biggest mark value first.
 * 2. Not held but tradable — the row can start a buy, so it sits above the
 *    market instead of being buried at the end of the alphabet.
 * 3. Not held and not tradable (no price yet, or transfers paused) — nothing
 *    to do with the row.
 *
 * Alphabetical ordering only decides inside a group, which is what keeps the
 * "you can buy this" block reachable without scanning 184 symbols.
 */
export const stockHoldingSortRank = (
  holding: SortableStockHoldingRow,
  canQuote: boolean
): 0 | 1 | 2 => {
  if (holding.balance > 0n) {
    return 0;
  }

  return canQuote && holding.price !== null && holding.transferPaused !== true
    ? 1
    : 2;
};

export const sortStockHoldingRows = <T extends SortableStockHoldingRow>(
  rows: T[],
  canQuote: boolean
): T[] =>
  rows.toSorted((left, right) => {
    const rankDiff =
      stockHoldingSortRank(left, canQuote) -
      stockHoldingSortRank(right, canQuote);

    if (rankDiff !== 0) {
      return rankDiff;
    }

    if (left.balance > 0n) {
      const valueDiff =
        (stockHoldingValueUsd(right, right.price) ?? 0) -
        (stockHoldingValueUsd(left, left.price) ?? 0);

      if (valueDiff !== 0) {
        return valueDiff;
      }
    }

    return left.token.name.localeCompare(right.token.name);
  });

export interface LiquiditySortableStockHoldingRow
  extends SortableStockHoldingRow {
  liquidityUsd: number | null;
  multiplier?: number | null;
}

const knownLiquidityUsd = (value: number | null): number | null =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;

/**
 * Orders rows by pool liquidity first (deepest pool first). Rows without known
 * liquidity (or tied on liquidity) fall back to the wallet's USD balance, then
 * held share count, and finally alphabetical order by token name.
 */
export const sortStockHoldingRowsByLiquidity = <
  T extends LiquiditySortableStockHoldingRow
>(
  rows: readonly T[],
  locale?: string
): T[] =>
  rows.toSorted((left, right) => {
    const leftLiquidity = knownLiquidityUsd(left.liquidityUsd);
    const rightLiquidity = knownLiquidityUsd(right.liquidityUsd);

    if (leftLiquidity !== null && rightLiquidity !== null) {
      if (leftLiquidity !== rightLiquidity) {
        return rightLiquidity - leftLiquidity;
      }
    } else if (leftLiquidity !== null) {
      return -1;
    } else if (rightLiquidity !== null) {
      return 1;
    }

    const leftValue =
      left.balance > 0n ? (stockHoldingValueUsd(left, left.price) ?? 0) : 0;
    const rightValue =
      right.balance > 0n ? (stockHoldingValueUsd(right, right.price) ?? 0) : 0;

    if (leftValue !== rightValue) {
      return rightValue - leftValue;
    }

    const leftShares =
      left.balance > 0n ? stockHoldingShareCount(left, left.multiplier) : 0;
    const rightShares =
      right.balance > 0n ? stockHoldingShareCount(right, right.multiplier) : 0;

    if (leftShares !== rightShares) {
      return rightShares - leftShares;
    }

    return left.token.name.localeCompare(right.token.name, locale);
  });

/**
 * The same order read from the other end. Rows without the sorted figure stay
 * last in both directions: flipped along, "lowest first" would open on a page
 * of dashes.
 */
export const reverseKnownRows = <T>(
  sorted: readonly T[],
  isKnown: (row: T) => boolean
): T[] => [
  ...sorted.filter(isKnown).reverse(),
  ...sorted.filter((row) => !isKnown(row))
];

export interface PortfolioDayChange {
  /** Value change in USD over the rows that have a 24-hour reference. */
  changeUsd: number;
  /** `changeUsd` against those rows' value a day ago. */
  changePercent: number;
  /** How many held rows the figure covers. */
  coveredCount: number;
}

/**
 * The portfolio's move over the last 24 hours, priced from each row's own
 * change: a row's value a day ago is its value now divided by (1 + change).
 * Rows without a price or without history are left out rather than counted as
 * flat, so the figure never claims a row stood still. Null when none qualify.
 */
export const summarizePortfolioDayChange = <
  T extends StockHoldingAmount & {
    change24h: number | null;
    price: number | null;
  }
>(
  holdings: readonly T[]
): PortfolioDayChange | null => {
  let nowUsd = 0;
  let thenUsd = 0;
  let coveredCount = 0;

  for (const holding of holdings) {
    const valueUsd = stockHoldingValueUsd(holding, holding.price);

    if (
      valueUsd === null ||
      !(valueUsd > 0) ||
      holding.change24h === null ||
      holding.change24h <= -100
    ) {
      continue;
    }

    nowUsd += valueUsd;
    thenUsd += valueUsd / (1 + holding.change24h / 100);
    coveredCount += 1;
  }

  if (coveredCount === 0 || !(thenUsd > 0)) {
    return null;
  }

  return {
    changePercent: ((nowUsd - thenUsd) / thenUsd) * 100,
    changeUsd: nowUsd - thenUsd,
    coveredCount
  };
};
