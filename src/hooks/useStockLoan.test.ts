import { describe, expect, test } from "vitest";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import {
  mergeCollateral,
  type StockLoanPosition
} from "@/helpers/stockLoan/position";
import { resolveStockLoanEntry } from "@/hooks/useStockLoan";

const AAPL = "0xb200000000000000000000c2e324d24d7eecd1fb";
const COKE = "0xb200000000000000000000ffef181db6dc5ed6a3";

const market = (
  overrides: Partial<StockLoanMarket> = {},
  stock: Partial<StockLoanMarket["stocks"][string]> = {}
): StockLoanMarket => ({
  availableUsdc: 2_000_000,
  borrowApy: 3.79,
  isBorrowable: true,
  isLendable: true,
  isRegionAllowed: true,
  lendRoomUsdc: 1_000_000,
  stocks: {
    [AAPL]: {
      capLeft: 11_000,
      collateralFactor: 0.65,
      collateralRisk: 0,
      contractAddress: AAPL,
      isPaused: false,
      isSuppliable: true,
      maxPenalty: 0.055,
      priceUsd: 343.86648105,
      reserveId: 0,
      symbol: "AAPLc",
      ...stock
    }
  },
  supplyApy: 2.86,
  ...overrides
});

const position = (
  overrides: Partial<StockLoanPosition> = {}
): StockLoanPosition => ({
  collateral: {},
  debt: 0n,
  ethWei: 0n,
  health: null,
  lent: 0n,
  riskPremium: 0,
  usdcBalance: 0n,
  ...overrides
});

const loan = position({
  collateral: {
    [AAPL]: { amount: 1_000_000_000n, isCollateral: true, reserveId: 0 }
  },
  debt: 1_000_420_000n,
  health: 2.2342
});

const entry = (input: Partial<Parameters<typeof resolveStockLoanEntry>[0]>) =>
  resolveStockLoanEntry({
    contractAddress: AAPL,
    market: market(),
    position: position(),
    walletAmount: 10,
    ...input
  });

describe("resolveStockLoanEntry", () => {
  test("offers what the wallet's shares safely carry", () => {
    expect(entry({})).toEqual({ kind: "offer", limitUsd: 1490.08 });
  });

  test("keeps the way to a loan for a holding of any size", () => {
    // $1.73 of Apple, whose owner found no button at all (2026-12-26).
    expect(entry({ walletAmount: 0.005 })).toEqual({
      kind: "offer",
      limitUsd: 0.74
    });
    expect(entry({ walletAmount: 0.00001 })).toEqual({
      kind: "offer",
      limitUsd: 0
    });
  });

  test("offers by the wallet alone while the loan itself cannot be read", () => {
    expect(entry({ position: undefined })).toMatchObject({ kind: "offer" });
  });

  test("stays away where the tokens may not be offered", () => {
    expect(entry({ market: market({ isRegionAllowed: false }) })).toBeNull();
    expect(entry({ market: null })).toBeNull();
    expect(entry({ contractAddress: COKE })).toBeNull();
    expect(entry({ walletAmount: 0 })).toBeNull();
  });

  test("keeps an open loan reachable whatever the region or API says", () => {
    const view = {
      kind: "loan",
      view: { debtUsd: 1000.42, state: "safe" }
    };

    expect(
      entry({ market: market({ isRegionAllowed: false }), position: loan })
    ).toMatchObject(view);
    expect(
      entry({ market: null, position: loan, walletAmount: 0 })
    ).toMatchObject(view);
    expect(entry({ contractAddress: COKE, position: loan })).toBeNull();
  });

  test("keeps shares without a loan reachable too", () => {
    const parked = position({ collateral: loan.collateral });
    const reachable = { kind: "collateral" };

    for (const terms of [
      null,
      market({ isRegionAllowed: false }),
      market({ isBorrowable: false }),
      market({ availableUsdc: 0 })
    ]) {
      expect(
        entry({ market: terms, position: parked, walletAmount: 0 })
      ).toEqual(reachable);
    }

    expect(entry({ position: parked, walletAmount: 0 })).toMatchObject({
      kind: "offer"
    });
  });

  test("says why there is no loan to take", () => {
    expect(entry({ market: market({}, { isPaused: true }) })).toEqual({
      kind: "locked",
      reason: "paused"
    });
    expect(entry({ market: market({}, { capLeft: 0 }) })).toEqual({
      kind: "locked",
      reason: "full"
    });
    expect(entry({ market: market({ availableUsdc: 0 }) })).toEqual({
      kind: "locked",
      reason: "empty"
    });
  });
});

describe("mergeCollateral", () => {
  const row = (balance: bigint, decimals = 8) => ({
    balance,
    decimals,
    token: {
      contractAddress: AAPL.toUpperCase().replace("0X", "0x"),
      iconUrl: null,
      name: "Apple Inc.",
      symbol: "AAPLc"
    }
  });

  test("counts shares on Aave as still owned, and says how many", () => {
    expect(mergeCollateral([row(200_000_000n)], loan)[0]).toMatchObject({
      balance: 1_200_000_000n,
      collateral: 1_000_000_000n
    });
  });

  test("leaves a wallet without a loan as it was", () => {
    expect(mergeCollateral([row(200_000_000n)], position())[0]).toMatchObject({
      balance: 200_000_000n,
      collateral: 0n
    });
    expect(mergeCollateral([row(1n)], undefined)[0]?.balance).toBe(1n);
  });
});
