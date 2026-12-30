import {
  borrowPowerUsd,
  type LoanCollateral
} from "@/helpers/stockLoan/loanMath";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import type { StockHolding } from "@/helpers/tokenizedStockTrade/holdings";
import { unitsToNumber } from "@/helpers/unitsToNumber";

/** Every tokenized stock and the reserves Aave keeps for them use this scale. */
export const STOCK_UNIT_DECIMALS = 8;
export const USDC_UNIT_DECIMALS = 6;

export interface StockLoanPosition {
  /** Stocks held by Aave for this wallet, keyed by lowercase token address. */
  collateral: Record<
    string,
    {
      /** Token units with `STOCK_UNIT_DECIMALS`. */
      amount: bigint;
      /** False when the owner switched it off as collateral on Aave itself. */
      isCollateral: boolean;
      reserveId: number;
    }
  >;
  /** USDC owed, interest included. */
  debt: bigint;
  /** Pays the network fee. */
  ethWei: bigint;
  /** Aave's health factor; null without debt. */
  health: number | null;
  /** USDC this wallet lends to the market, interest included. */
  lent: bigint;
  /** What riskier collateral adds to the interest, 0–1. */
  riskPremium: number;
  usdcBalance: bigint;
}

export const stockUnitsToNumber = (units: bigint): number =>
  unitsToNumber(units, STOCK_UNIT_DECIMALS);

export const usdcUnitsToNumber = (units: bigint): number =>
  unitsToNumber(units, USDC_UNIT_DECIMALS);

/** The position's collateral with today's terms, for `loanMath`. */
export const loanCollateralOf = (
  position: StockLoanPosition | null | undefined,
  market: StockLoanMarket | null | undefined
): (LoanCollateral & { contractAddress: string })[] =>
  Object.entries(position?.collateral ?? {}).flatMap(
    ([contractAddress, { amount, isCollateral }]) => {
      const stock = market?.stocks[contractAddress];

      return stock && isCollateral
        ? [
            {
              amount: stockUnitsToNumber(amount),
              collateralFactor: stock.collateralFactor,
              collateralRisk: stock.collateralRisk,
              contractAddress,
              priceUsd: stock.priceUsd
            }
          ]
        : [];
    }
  );

/**
 * The borrowing power Aave counts behind the open loan. Paying back and adding
 * shares leave a loan on the terms it was last opened with, so they are measured
 * by this; borrowing more or taking shares out moves it to today's terms, which
 * is `positionPowerUsd`.
 */
export const loanPowerUsd = (position: StockLoanPosition): number =>
  (position.health ?? 0) * usdcUnitsToNumber(position.debt);

/** Borrowing power on today's terms; the debt may still sit on older ones. */
export const positionPowerUsd = (
  position: StockLoanPosition | null | undefined,
  market: StockLoanMarket | null | undefined
): number => borrowPowerUsd(loanCollateralOf(position, market));

/**
 * Wallet balances plus what the same wallet has in Aave. Collateral still
 * belongs to its owner, so every figure built on `balance` — value, profit,
 * the ring — keeps counting it; `collateral` says how much of it cannot be
 * sold right now.
 */
export const mergeCollateral = <T extends StockHolding>(
  holdings: readonly T[],
  position: StockLoanPosition | null | undefined
): (T & { collateral: bigint })[] =>
  holdings.map((holding) => {
    const collateral =
      position?.collateral[holding.token.contractAddress.toLowerCase()]
        ?.amount ?? 0n;

    return collateral > 0n
      ? {
          ...holding,
          balance: holding.balance + collateral,
          collateral,
          decimals: STOCK_UNIT_DECIMALS
        }
      : { ...holding, collateral };
  });
