import { loanHealth } from "@/helpers/stockLoan/loanMath";
import { fetchStockLoanMarket } from "@/helpers/stockLoan/market";
import {
  positionPowerUsd,
  usdcUnitsToNumber
} from "@/helpers/stockLoan/position";
import { readStockLoanPosition } from "@/helpers/stockLoan/positionRead";
import { sleep } from "@/helpers/walletConnectionDevice";

/** Thrown when the terms moved between choosing an amount and signing it. */
export class StockLoanChangedError extends Error {}

/**
 * The amount was chosen at 1.5 or safer. A price that slips a little on the
 * way to the wallet is fine; past this the reader has to look again.
 */
const MIN_SIGNING_HEALTH = 1.4;
/** A public node can trail the block that just took the collateral. */
const READ_ATTEMPTS = 5;
const READ_PAUSE_MS = 1500;

/** One last look at price, pool and collateral before a loan is signed. */
export const assertBorrowStillSafe = async (
  owner: string,
  borrow: number
): Promise<void> => {
  for (let attempt = 1; attempt <= READ_ATTEMPTS; attempt += 1) {
    const [market, position] = await Promise.all([
      fetchStockLoanMarket(),
      readStockLoanPosition(owner)
    ]);
    const health = loanHealth(
      positionPowerUsd(position, market),
      usdcUnitsToNumber(position.debt) + borrow
    );

    if (
      market.isRegionAllowed &&
      market.isBorrowable &&
      market.availableUsdc >= borrow &&
      health !== null &&
      health >= MIN_SIGNING_HEALTH
    ) {
      return;
    }

    if (attempt < READ_ATTEMPTS) {
      await sleep(READ_PAUSE_MS);
    }
  }

  throw new StockLoanChangedError("Loan terms changed before signing");
};
