import { describe, expect, it } from "vitest";
import { summarizePortfolioDayChange } from "@/helpers/tokenizedStockTrade/holdings";

const row = (
  amount: number,
  price: number | null,
  change24h: number | null
) => ({
  balance: BigInt(Math.round(amount * 1e8)),
  change24h,
  decimals: 8,
  price
});

describe("summarizePortfolioDayChange", () => {
  it("prices each row's value a day ago from its own change", () => {
    // 1 × $110 that was $100 (+10%) and 2 × $45 that was $50 (-10%).
    const result = summarizePortfolioDayChange([
      row(1, 110, 10),
      row(2, 45, -10)
    ]);

    expect(result?.changeUsd).toBeCloseTo(0, 6);
    expect(result?.changePercent).toBeCloseTo(0, 6);
    expect(result?.coveredCount).toBe(2);
  });

  it("leaves out rows with no price or no history instead of calling them flat", () => {
    const result = summarizePortfolioDayChange([
      row(1, 102, 2),
      row(5, 10, null),
      row(3, null, 4)
    ]);

    expect(result?.coveredCount).toBe(1);
    expect(result?.changeUsd).toBeCloseTo(2, 6);
    expect(result?.changePercent).toBeCloseTo(2, 6);
  });

  it("answers null without any history", () => {
    expect(summarizePortfolioDayChange([row(1, 10, null)])).toBeNull();
    expect(summarizePortfolioDayChange([])).toBeNull();
  });
});
