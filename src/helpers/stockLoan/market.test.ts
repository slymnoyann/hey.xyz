import { describe, expect, test } from "vitest";
import {
  parseStockLoanReserves,
  parseTraceCountry
} from "@/helpers/stockLoan/market";

const AAPL = "0xb200000000000000000000C2e324d24d7eEcd1fb";
const amount = (value: string) => ({ amount: { value } });
const percent = (normalized: string) => ({ normalized });

const stock = (overrides: Record<string, unknown> = {}) => ({
  asset: {
    summary: { availableLiquidity: amount("3550.02") },
    underlying: { address: AAPL, info: { symbol: "AAPLc" } }
  },
  canBorrow: false,
  canSupply: true,
  canUseAsCollateral: true,
  onChainId: "0",
  settings: {
    borrowCap: amount("0"),
    collateralFactor: percent("65.00"),
    collateralRisk: percent("0"),
    maxLiquidationBonus: percent("5.500"),
    supplyCap: amount("15000.00000000")
  },
  status: { active: true, frozen: false, paused: false },
  summary: {
    borrowApy: percent("0"),
    borrowed: amount("0"),
    supplied: { ...amount("3550.02"), exchangeRate: { value: "343.86648105" } },
    supplyApy: percent("0")
  },
  ...overrides
});

const usdc = {
  asset: {
    summary: { availableLiquidity: amount("2294074.99") },
    underlying: {
      address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      info: { symbol: "USDC" }
    }
  },
  canBorrow: true,
  canSupply: true,
  canUseAsCollateral: false,
  onChainId: "7",
  settings: {
    borrowCap: amount("21000000"),
    collateralFactor: percent("0"),
    collateralRisk: percent("0"),
    maxLiquidationBonus: percent("0"),
    supplyCap: amount("32000000")
  },
  status: { active: true, frozen: false, paused: false },
  summary: {
    borrowApy: percent("3.7947"),
    borrowed: amount("11791741.77"),
    supplied: { ...amount("14060258.51"), exchangeRate: { value: "0.9997" } },
    supplyApy: percent("2.8576")
  }
};

const AAPL_KEY = AAPL.toLowerCase();

describe("parseStockLoanReserves", () => {
  test("reads terms, price and what the pool can still lend", () => {
    const market = parseStockLoanReserves([stock(), usdc]);

    expect(market?.stocks[AAPL_KEY]).toMatchObject({
      collateralFactor: 0.65,
      isPaused: false,
      isSuppliable: true,
      maxPenalty: 0.055,
      priceUsd: 343.86648105,
      reserveId: 0,
      symbol: "AAPLc"
    });
    expect(market?.stocks[AAPL_KEY]?.capLeft).toBeCloseTo(11449.98, 2);
    expect(market).toMatchObject({
      availableUsdc: 2294074.99,
      borrowApy: 3.7947,
      isBorrowable: true,
      supplyApy: 2.8576
    });
  });

  test("the borrow cap wins once it leaves less than the pool holds", () => {
    const capped = {
      ...usdc,
      settings: { ...usdc.settings, borrowCap: amount("11791800") }
    };

    expect(parseStockLoanReserves([capped])?.availableUsdc).toBeCloseTo(
      58.23,
      2
    );
  });

  test("a paused reserve takes nothing, a frozen one only no new collateral", () => {
    const paused = parseStockLoanReserves([
      stock({ status: { active: true, frozen: false, paused: true } }),
      usdc
    ]);
    const frozen = parseStockLoanReserves([
      stock({ status: { active: true, frozen: true, paused: false } }),
      usdc
    ]);

    expect(paused?.stocks[AAPL_KEY]).toMatchObject({
      isPaused: true,
      isSuppliable: false
    });
    expect(frozen?.stocks[AAPL_KEY]).toMatchObject({
      isPaused: false,
      isSuppliable: false
    });
  });

  test("drops a stock with a figure missing instead of guessing it", () => {
    const noPrice = stock();
    noPrice.summary = {
      ...noPrice.summary,
      supplied: { ...amount("1"), exchangeRate: { value: "" } }
    };

    expect(parseStockLoanReserves([noPrice, usdc])?.stocks).toEqual({});
  });

  test("is no market at all without the USDC reserve", () => {
    expect(parseStockLoanReserves([stock()])).toBeNull();
    expect(parseStockLoanReserves(null)).toBeNull();
  });
});

test("parseTraceCountry reads Cloudflare's trace and nothing else", () => {
  expect(parseTraceCountry("fl=1\nip=1.1.1.1\nloc=TR\ntls=on\n")).toBe("TR");
  expect(parseTraceCountry("<!doctype html><title>Hey</title>")).toBeNull();
});
