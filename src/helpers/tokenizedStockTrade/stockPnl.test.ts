import { describe, expect, it } from "vitest";
import {
  buildStockPnlShareStats,
  buildStockPortfolioPnl,
  buildStockPositionPnl,
  type StockPnlBook,
  type StockPortfolioPnl
} from "@/helpers/tokenizedStockTrade/stockPnl";

const AAPL = "0xB200000000000000000000C2e324d24d7eEcd1fb";
const NVDA = "0xb200000000000000000000000000000000000abc";

const holding = (
  contractAddress: string,
  shares: number,
  price: number | null
) => ({
  balance: BigInt(Math.round(shares * 1e8)),
  decimals: 8,
  price,
  token: { contractAddress }
});

const book = (overrides: Partial<StockPnlBook>): StockPnlBook => ({
  boughtUsd: 0,
  costUsd: 0,
  fillCount: 1,
  qty: 0,
  realizedUsd: 0,
  soldUsd: 0,
  symbol: "AAPLc",
  ...overrides
});

describe("buildStockPositionPnl", () => {
  it("prices the held shares against average cost", () => {
    const pnl = buildStockPositionPnl(
      holding(AAPL, 2, 120),
      book({ costUsd: 200, qty: 2, realizedUsd: 5 })
    );

    expect(pnl.averageCostUsd).toBe(100);
    expect(pnl.unrealizedUsd).toBeCloseTo(40, 9);
    expect(pnl.unrealizedPercent).toBeCloseTo(20, 9);
    expect(pnl.realizedUsd).toBe(5);
    expect(pnl.untrackedQty).toBe(0);
  });

  it("keeps shares received without a trade out of the PnL", () => {
    const pnl = buildStockPositionPnl(
      holding(AAPL, 3, 120),
      book({ costUsd: 100, qty: 1 })
    );

    expect(pnl.unrealizedUsd).toBeCloseTo(20, 9);
    expect(pnl.untrackedQty).toBeCloseTo(2, 9);
  });

  it("has no PnL without a tracked cost or a price", () => {
    expect(
      buildStockPositionPnl(holding(AAPL, 1, 10), undefined).unrealizedUsd
    ).toBeNull();
    expect(
      buildStockPositionPnl(
        holding(AAPL, 1, null),
        book({ costUsd: 10, qty: 1 })
      ).unrealizedUsd
    ).toBeNull();
  });
});

describe("buildStockPortfolioPnl", () => {
  it("adds realized profit from books that are already closed", () => {
    const pnl = buildStockPortfolioPnl(
      [holding(AAPL, 1, 150), holding(NVDA, 1, 50)],
      {
        [AAPL.toLowerCase()]: book({ costUsd: 100, qty: 1 }),
        "0xclosed": book({ realizedUsd: -30 })
      }
    );

    expect(pnl?.unrealizedUsd).toBeCloseTo(50, 9);
    expect(pnl?.realizedUsd).toBe(-30);
    expect(pnl?.netUsd).toBeCloseTo(20, 9);
    expect(pnl?.trackedCostUsd).toBeCloseTo(100, 9);
    expect(pnl?.untrackedCount).toBe(1);
  });

  it("is null when the wallet has no trade history", () => {
    expect(buildStockPortfolioPnl([holding(AAPL, 1, 10)], {})).toBeNull();
  });
});

describe("buildStockPnlShareStats", () => {
  it("leads with the return on everything put in and names the best holding", () => {
    const books = {
      [AAPL.toLowerCase()]: book({ costUsd: 200, qty: 2 }),
      [NVDA.toLowerCase()]: book({
        costUsd: 100,
        qty: 1,
        realizedUsd: 10,
        soldUsd: 60,
        symbol: "NVDAc"
      })
    };
    const holdings = [
      {
        ...holding(AAPL, 2, 110),
        token: { contractAddress: AAPL, symbol: "AAPLc" }
      },
      {
        ...holding(NVDA, 1, 130),
        token: { contractAddress: NVDA, symbol: "NVDAc" }
      }
    ];
    const pnl = buildStockPortfolioPnl(holdings, books);
    expect(pnl).not.toBeNull();
    const stats = buildStockPnlShareStats(
      holdings,
      books,
      pnl as StockPortfolioPnl
    );

    // Unrealized +20 + 30 = 50 on 300; realized 10 on the 50 the sold shares cost.
    expect(stats.unrealizedPercent).toBeCloseTo((50 / 300) * 100, 6);
    expect(stats.realizedPercent).toBeCloseTo(20, 6);
    expect(stats.returnPercent).toBeCloseTo((60 / 350) * 100, 6);
    expect(stats.best).toEqual({ percent: 30, symbol: "NVDAc" });
  });

  it("has no percentages without a cost to measure against", () => {
    const books = { [AAPL.toLowerCase()]: book({ realizedUsd: 0 }) };
    const pnl = buildStockPortfolioPnl([], books);
    const stats = buildStockPnlShareStats([], books, pnl as StockPortfolioPnl);
    expect(stats.returnPercent).toBeNull();
    expect(stats.best).toBeNull();
  });
});
