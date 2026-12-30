import { addToSafe } from "@/helpers/stockLoan/loanMath";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import { stockUnitsToNumber } from "@/helpers/stockLoan/position";
import { formatStockSymbol } from "@/helpers/tokenizedStocks";

export interface LoanRescue {
  amount: number;
  contractAddress: string;
  symbol: string;
}

/**
 * The wallet's own holding that alone brings a loan back to the safe line, the
 * most valuable one when several can. Null leaves paying as the only way out.
 */
export const findLoanRescue = (
  holdings: readonly {
    balance: bigint;
    collateral: bigint;
    token: { contractAddress: string };
  }[],
  market: StockLoanMarket,
  power: number,
  debt: number
): LoanRescue | null => {
  let best: LoanRescue | null = null;
  let bestValue = 0;

  for (const holding of holdings) {
    const contractAddress = holding.token.contractAddress.toLowerCase();
    const stock = market.stocks[contractAddress];
    const free = stockUnitsToNumber(holding.balance - holding.collateral);

    if (!stock?.isSuppliable || !(free > 0)) {
      continue;
    }

    const exact = addToSafe(power, debt, stock);
    // Rounded up, so the button really does reach the safe line.
    const amount =
      exact >= 1 ? Math.ceil(exact) : Math.ceil(exact * 10_000) / 10_000;
    const value = free * stock.priceUsd;

    if (amount <= free && amount <= stock.capLeft && value > bestValue) {
      best = {
        amount,
        contractAddress,
        symbol: formatStockSymbol(stock.symbol)
      };
      bestValue = value;
    }
  }

  return best;
};
