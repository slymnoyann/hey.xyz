import { describe, expect, test } from "vitest";
import {
  isStockPriceFrozen,
  isUsMarketOpen,
  nextStockPriceStart
} from "@/helpers/usMarketStatus";

describe("isUsMarketOpen", () => {
  test("open inside the regular session", () => {
    // Tue 2026-11-24 10:00 EST = 15:00 UTC
    expect(isUsMarketOpen(new Date("2026-11-24T15:00:00Z"))).toBe(true);
    // Summer time: Wed 2026-07-08 15:59 EDT = 19:59 UTC
    expect(isUsMarketOpen(new Date("2026-07-08T19:59:00Z"))).toBe(true);
  });

  test("closed before the bell, after the close, on weekends and holidays", () => {
    expect(isUsMarketOpen(new Date("2026-11-24T14:29:00Z"))).toBe(false);
    expect(isUsMarketOpen(new Date("2026-11-24T21:00:00Z"))).toBe(false);
    expect(isUsMarketOpen(new Date("2026-11-28T16:00:00Z"))).toBe(false);
    // Thanksgiving 2026-11-26
    expect(isUsMarketOpen(new Date("2026-11-26T16:00:00Z"))).toBe(false);
  });
});

describe("the onchain price", () => {
  const frozen = (iso: string) => isStockPriceFrozen(new Date(iso));
  const start = (iso: string) =>
    nextStockPriceStart(new Date(iso))?.toISOString();

  test("moves around the clock on trading days", () => {
    // Tue 2026-12-22 03:00 EST, long before the bell
    expect(frozen("2026-12-22T08:00:00Z")).toBe(false);
    expect(start("2026-12-22T08:00:00Z")).toBeUndefined();
  });

  test("stands still from Friday 20:00 to Sunday 20:00 New York time", () => {
    // Fri 2026-12-18 19:59 EST and 20:00 EST
    expect(frozen("2026-12-19T00:59:00Z")).toBe(false);
    expect(frozen("2026-12-19T01:00:00Z")).toBe(true);
    // Sunday 20:00 EST is Monday 01:00 UTC
    expect(start("2026-12-19T12:30:00Z")).toBe("2026-12-21T01:00:00.000Z");
    expect(frozen("2026-12-21T01:00:00Z")).toBe(false);
  });

  test("a holiday next to a weekend is one long gap", () => {
    // Christmas 2026 is a Friday: frozen from Thursday 20:00 EST
    expect(frozen("2026-12-25T00:59:00Z")).toBe(false);
    expect(start("2026-12-25T01:00:00Z")).toBe("2026-12-28T01:00:00.000Z");
  });

  test("follows summer time", () => {
    // Sunday 20:00 EDT is Monday 00:00 UTC
    expect(start("2026-07-11T12:00:00Z")).toBe("2026-07-13T00:00:00.000Z");
  });
});
