import { describe, expect, test } from "vitest";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import { findLoanRescue } from "@/helpers/stockLoan/rescue";

const NVDA = "0xb20000000000000000000078ee7ce2fe4908108c";
const TSLA = "0xb2000000000000000000001e800a7f5189430cd0";

const stock = (contractAddress: string, symbol: string, priceUsd: number) => ({
  capLeft: 1000,
  collateralFactor: 0.65,
  collateralRisk: 0,
  contractAddress,
  isPaused: false,
  isSuppliable: true,
  maxPenalty: 0.055,
  priceUsd,
  reserveId: 1,
  symbol
});

const market = {
  stocks: {
    [NVDA]: stock(NVDA, "NVDAc", 142.72),
    [TSLA]: stock(TSLA, "TSLAc", 394.16)
  }
} as unknown as StockLoanMarket;

const holding = (contractAddress: string, shares: number, locked = 0) => ({
  balance: BigInt(Math.round((shares + locked) * 1e8)),
  collateral: BigInt(Math.round(locked * 1e8)),
  token: { contractAddress }
});

/** 1,490.86 USDC against ten AAPLc that fell to $250.40. */
const POWER = 2504 * 0.65;
const DEBT = 1490.86;

describe("findLoanRescue", () => {
  test("picks the most valuable holding that is enough on its own", () => {
    expect(
      findLoanRescue([holding(TSLA, 4), holding(NVDA, 12)], market, POWER, DEBT)
    ).toEqual({ amount: 7, contractAddress: NVDA, symbol: "$NVDAc" });
    expect(
      findLoanRescue(
        [holding(TSLA, 40), holding(NVDA, 12)],
        market,
        POWER,
        DEBT
      )
    ).toMatchObject({ amount: 3, symbol: "$TSLAc" });
  });

  test("counts only shares still in the wallet", () => {
    expect(
      findLoanRescue([holding(NVDA, 2, 50)], market, POWER, DEBT)
    ).toBeNull();
  });
});
