import { SAFE_HEALTH, safeBorrowLimit } from "@/helpers/stockLoan/loanMath";
import type {
  StockLoanMarket,
  StockLoanStock
} from "@/helpers/stockLoan/market";
import {
  loanCollateralOf,
  type StockLoanPosition,
  stockUnitsToNumber,
  usdcUnitsToNumber
} from "@/helpers/stockLoan/position";

/**
 * The smallest loan, one step of the amount field. Aave has no minimum of its
 * own: one cent goes through, and all three signatures cost about as much on
 * Base. This was a dollar once, so whoever held less than $2.31 of a stock found
 * no button to borrow with, and no word on why.
 */
export const MIN_LOAN_USDC = 0.01;

/** Less than this left to lend, and the market has run dry for everybody. */
export const MIN_POOL_USDC = 1;

export interface StockLoanOffer<Holding> {
  holding: Holding;
  /** Most USDC with this holding put up next to what already is. */
  limitUsd: number;
}

export interface StockLoanOffers<Holding> {
  /** What can be put up right now, the largest first. */
  offers: StockLoanOffer<Holding>[];
  /** What each stock adds to the total, put up already or not. */
  parts: { holding: Holding; usd: number }[];
  /** Most USDC with all of it put up. */
  totalUsd: number;
}

interface OfferedHolding {
  balance: bigint;
  collateral: bigint;
  token: { contractAddress: string };
}

/** The part of a stock's value that can be had as USDC, 0–1. */
export const loanShareOf = (
  stock: Pick<StockLoanStock, "collateralFactor">
): number => stock.collateralFactor / SAFE_HEALTH;

/** The most any stock of the market brings in, for whoever holds none yet. */
export const bestLoanShare = (market: StockLoanMarket): number =>
  Math.max(0, ...Object.values(market.stocks).map(loanShareOf));

/** Whether somebody here could take a first loan today. */
export const isLoanOffered = (
  market: StockLoanMarket | null | undefined
): market is StockLoanMarket =>
  Boolean(
    market?.isRegionAllowed &&
      market.isBorrowable &&
      market.availableUsdc >= MIN_POOL_USDC
  );

/** Most USDC `amount` tokens of one stock bring in by themselves; 0 for none. */
export const singleOfferUsd = (
  market: StockLoanMarket | null | undefined,
  contractAddress: string,
  amount: number
): number => {
  const stock = isLoanOffered(market)
    ? market.stocks[contractAddress.toLowerCase()]
    : undefined;

  return market && stock?.isSuppliable && !stock.isPaused
    ? safeBorrowLimit({
        availableUsdc: market.availableUsdc,
        collateral: [{ ...stock, amount: Math.min(amount, stock.capLeft) }],
        debt: 0
      })
    : 0;
};

/**
 * What the wallet's stocks could bring in without being sold: each by itself and
 * all of them together. One can be put up right away; the others are added to the
 * same loan afterwards.
 */
export const stockLoanOffers = <Holding extends OfferedHolding>(
  holdings: readonly Holding[],
  market: StockLoanMarket | null | undefined,
  position: StockLoanPosition | null | undefined
): StockLoanOffers<Holding> => {
  if (!isLoanOffered(market)) {
    return { offers: [], parts: [], totalUsd: 0 };
  }

  const there = loanCollateralOf(position, market);
  const debt = usdcUnitsToNumber(position?.debt ?? 0n);
  const known = holdings.flatMap((holding) => {
    const stock = market.stocks[holding.token.contractAddress.toLowerCase()];

    return stock
      ? [
          {
            free:
              stock.isSuppliable && !stock.isPaused
                ? Math.min(
                    stockUnitsToNumber(holding.balance - holding.collateral),
                    stock.capLeft
                  )
                : 0,
            holding,
            stock
          }
        ]
      : [];
  });
  const free = known.filter((entry) => entry.free > 0);
  const limitWith = (entries: typeof free): number =>
    safeBorrowLimit({
      availableUsdc: market.availableUsdc,
      collateral: [
        ...there,
        ...entries.map((entry) => ({ ...entry.stock, amount: entry.free }))
      ],
      debt
    });

  return {
    offers: free
      .map((entry) => ({
        holding: entry.holding,
        limitUsd: limitWith([entry])
      }))
      .filter(({ limitUsd }) => limitUsd >= MIN_LOAN_USDC)
      .sort((left, right) => right.limitUsd - left.limitUsd),
    parts: known
      .map((entry) => ({
        holding: entry.holding,
        usd:
          (entry.free +
            (there.find(
              ({ contractAddress }) =>
                contractAddress === entry.stock.contractAddress
            )?.amount ?? 0)) *
          entry.stock.priceUsd *
          loanShareOf(entry.stock)
      }))
      .filter(({ usd }) => usd >= MIN_LOAN_USDC)
      .sort((left, right) => right.usd - left.usd),
    totalUsd: limitWith(free)
  };
};
