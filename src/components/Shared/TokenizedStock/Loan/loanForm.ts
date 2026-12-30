import { type Address, formatUnits, type Hex, parseUnits } from "viem";
import type { LoanReceiptData } from "@/components/Shared/TokenizedStock/Loan/LoanReceipt";
import type { NamedCollateral } from "@/components/Shared/TokenizedStock/Loan/LoanSafety";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import {
  loanCollateralOf,
  STOCK_UNIT_DECIMALS,
  type StockLoanPosition
} from "@/helpers/stockLoan/position";
import { formatStockSymbol } from "@/helpers/tokenizedStocks";
import type { GuardedStep } from "@/hooks/useSignedSteps";

/** What every form of the loan sheet is handed. */
export interface LoanFormProps {
  address: Address;
  /** The wallet cannot pay the network fee. */
  isGasMissing: boolean;
  isPreparing: boolean;
  onRun: (
    build: () => Promise<GuardedStep[]>,
    receipt: (hash: Hex | null) => LoanReceiptData
  ) => void;
  position: StockLoanPosition;
}

export type LoanCollateralEntry = NamedCollateral & { contractAddress: string };

export const namedCollateral = (
  position: StockLoanPosition,
  market: StockLoanMarket | null | undefined
): LoanCollateralEntry[] =>
  loanCollateralOf(position, market).map((item) => ({
    ...item,
    symbol: formatStockSymbol(
      market?.stocks[item.contractAddress]?.symbol ?? ""
    )
  }));

/** The collateral after `change` token units of one stock move in or out. */
export const collateralAfter = (
  position: StockLoanPosition,
  market: StockLoanMarket,
  contractAddress: string | null,
  change: number
): LoanCollateralEntry[] => {
  const current = namedCollateral(position, market);
  const stock = contractAddress ? market.stocks[contractAddress] : undefined;

  if (!stock || change === 0) {
    return current;
  }

  // Adding to a reserve also switches it on, so shares that sat there unused
  // start counting along with the new ones.
  const held = Number(
    formatUnits(
      position.collateral[stock.contractAddress]?.amount ?? 0n,
      STOCK_UNIT_DECIMALS
    )
  );

  return [
    ...current.filter((item) => item.contractAddress !== stock.contractAddress),
    {
      amount: Math.max(0, held + change),
      collateralFactor: stock.collateralFactor,
      collateralRisk: stock.collateralRisk,
      contractAddress: stock.contractAddress,
      priceUsd: stock.priceUsd,
      symbol: formatStockSymbol(stock.symbol)
    }
  ].filter((item) => item.amount > 0);
};

/** Token units of `amount`, cut to what the token can express. */
export const toUnits = (amount: number, decimals: number): bigint =>
  parseUnits(Math.max(0, amount).toFixed(decimals) as `${number}`, decimals);

/** Typed text as units, or zero for anything that is not an amount yet. */
export const parseAmountUnits = (value: string, decimals: number): bigint => {
  try {
    const units = parseUnits(value as `${number}`, decimals);

    return units > 0n ? units : 0n;
  } catch {
    return 0n;
  }
};

export const minUnits = (left: bigint, right: bigint): bigint =>
  left < right ? left : right;

/** `percent` of `units` as the plain text an amount field holds. */
export const shareOfUnits = (
  units: bigint,
  percent: number,
  decimals: number
): string => formatUnits((units * BigInt(percent)) / 100n, decimals);
