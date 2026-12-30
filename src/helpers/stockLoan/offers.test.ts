import { describe, expect, test } from "vitest";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import {
  bestLoanShare,
  isLoanOffered,
  loanShareOf,
  singleOfferUsd,
  stockLoanOffers
} from "@/helpers/stockLoan/offers";
import type { StockLoanPosition } from "@/helpers/stockLoan/position";

const AAPL = "0xb200000000000000000000c2e324d24d7eecd1fb";
const NVDA = "0xb20000000000000000000078ee7ce2fe4908108c";
const COKE = "0xb200000000000000000000ffef181db6dc5ed6a3";

const stock = (
  contractAddress: string,
  priceUsd: number,
  collateralFactor: number,
  overrides: Partial<StockLoanMarket["stocks"][string]> = {}
): StockLoanMarket["stocks"][string] => ({
  capLeft: 10_000,
  collateralFactor,
  collateralRisk: 0,
  contractAddress,
  isPaused: false,
  isSuppliable: true,
  maxPenalty: 0.055,
  priceUsd,
  reserveId: 0,
  symbol: "TESTc",
  ...overrides
});

const market = (overrides: Partial<StockLoanMarket> = {}): StockLoanMarket => ({
  availableUsdc: 2_000_000,
  borrowApy: 3.7,
  isBorrowable: true,
  isLendable: true,
  isRegionAllowed: true,
  lendRoomUsdc: 1_000_000,
  stocks: { [AAPL]: stock(AAPL, 300, 0.6), [NVDA]: stock(NVDA, 150, 0.45) },
  supplyApy: 2.8,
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

const held = (contractAddress: string, count: number, collateral = 0) => ({
  balance: BigInt((count + collateral) * 1e8),
  collateral: BigInt(collateral * 1e8),
  token: { contractAddress }
});

const parked = position({
  collateral: {
    [AAPL]: { amount: 1_000_000_000n, isCollateral: true, reserveId: 0 }
  }
});

describe("stockLoanOffers", () => {
  test("puts the holding that brings in the most first, and adds them up", () => {
    const { offers, parts, totalUsd } = stockLoanOffers(
      [held(NVDA, 10), held(AAPL, 10), held(COKE, 99)],
      market(),
      position()
    );

    expect(offers.map(({ limitUsd }) => limitUsd)).toEqual([1200, 450]);
    expect(offers[0].holding.token.contractAddress).toBe(AAPL);
    expect(parts.map(({ usd }) => Math.round(usd))).toEqual([1200, 450]);
    expect(totalUsd).toBe(1650);
  });

  test("a dollar of a stock still brings in cents, a crumb brings in nothing", () => {
    const small = stockLoanOffers(
      [held(AAPL, 0.005), held(NVDA, 0.001)],
      market(),
      position()
    );

    expect(small.offers.map(({ limitUsd }) => limitUsd)).toEqual([0.6, 0.04]);
    expect(small.parts).toHaveLength(2);
    expect(small.totalUsd).toBe(0.64);
    expect(
      stockLoanOffers([held(AAPL, 0.00005)], market(), position())
    ).toEqual({ offers: [], parts: [], totalUsd: 0 });
  });

  test("counts what is put up already, even with nothing left in the wallet", () => {
    const { offers, parts, totalUsd } = stockLoanOffers(
      [held(AAPL, 0, 10)],
      market(),
      parked
    );

    expect(offers).toEqual([]);
    expect(parts).toHaveLength(1);
    expect(totalUsd).toBe(1200);
  });

  test("takes the open debt off and never offers more than the pool holds", () => {
    expect(
      stockLoanOffers([held(NVDA, 10)], market(), {
        ...parked,
        debt: 1_000_000_000n,
        health: 1.8
      }).totalUsd
    ).toBe(650);
    expect(
      stockLoanOffers([held(AAPL, 10)], market({ availableUsdc: 90 }), null)
        .totalUsd
    ).toBe(90);
  });

  test("leaves out what cannot be put up", () => {
    const closed = market({
      stocks: {
        [AAPL]: stock(AAPL, 300, 0.6, { isSuppliable: false }),
        [NVDA]: stock(NVDA, 150, 0.45, { isPaused: true })
      }
    });

    expect(
      stockLoanOffers([held(AAPL, 10), held(NVDA, 10)], closed, null)
    ).toEqual({ offers: [], parts: [], totalUsd: 0 });
  });

  test("offers nothing where the tokens may not be, or while borrowing stands still", () => {
    for (const terms of [
      { isRegionAllowed: false },
      { isBorrowable: false },
      { availableUsdc: 0 }
    ]) {
      expect(isLoanOffered(market(terms))).toBe(false);
      expect(
        stockLoanOffers([held(AAPL, 10)], market(terms), null).totalUsd
      ).toBe(0);
    }

    expect(isLoanOffered(undefined)).toBe(false);
    expect(isLoanOffered(market())).toBe(true);
  });
});

describe("singleOfferUsd", () => {
  test("says what a purchase could bring in, whatever the address's case", () => {
    expect(singleOfferUsd(market(), AAPL.toUpperCase(), 2)).toBe(240);
    expect(singleOfferUsd(market(), COKE, 2)).toBe(0);
    expect(singleOfferUsd(market({ isRegionAllowed: false }), AAPL, 2)).toBe(0);
    expect(singleOfferUsd(undefined, AAPL, 2)).toBe(0);
    expect(
      singleOfferUsd(
        market({ stocks: { [AAPL]: stock(AAPL, 300, 0.6, { capLeft: 1 }) } }),
        AAPL,
        2
      )
    ).toBe(120);
  });
});

describe("the share a stock brings in", () => {
  test("stays at the safe line, a third under what the market would allow", () => {
    expect(loanShareOf({ collateralFactor: 0.6 })).toBeCloseTo(0.4);
    expect(bestLoanShare(market())).toBeCloseTo(0.4);
    expect(bestLoanShare(market({ stocks: {} }))).toBe(0);
  });
});
