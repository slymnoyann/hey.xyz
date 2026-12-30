import { describe, expect, it } from "vitest";
import { getStockSector } from "@/helpers/tokenizedStockSector";
import {
  buildPortfolio7dCurve,
  buildPortfolioPositionsCsv
} from "@/helpers/tokenizedStockTrade/portfolioHistory";
import {
  formatMarketCountdown,
  getUsMarketStatus
} from "@/helpers/usMarketHours";
import type { StockHoldingRow } from "@/hooks/useStockHoldings";

describe("tokenizedStockSector", () => {
  it("classifies major tickers accurately", () => {
    expect(getStockSector({ name: "NVIDIA Corp", symbol: "NVDAc" })).toBe("ai");
    expect(getStockSector({ name: "Coinbase Global", symbol: "COINc" })).toBe(
      "cryptoStocks"
    );
    expect(getStockSector({ name: "Apple Inc.", symbol: "AAPLc" })).toBe(
      "tech"
    );
    expect(getStockSector({ name: "JPMorgan Chase", symbol: "JPMc" })).toBe(
      "finance"
    );
    expect(getStockSector({ name: "Eli Lilly", symbol: "LLYc" })).toBe(
      "healthcare"
    );
    expect(getStockSector({ name: "Exxon Mobil", symbol: "XOMc" })).toBe(
      "energy"
    );
  });
});

describe("usMarketHours", () => {
  it("reports open during regular NYSE hours and closed on weekends", () => {
    // Wednesday 2026-12-16 15:00 UTC = 10:00 AM EST (open, 360 min until 16:00)
    const openStatus = getUsMarketStatus(new Date("2026-12-16T15:00:00Z"));
    expect(openStatus.isOpen).toBe(true);
    expect(openStatus.minutesUntilChange).toBe(360);

    // Saturday 2026-12-19 15:00 UTC = 10:00 AM EST (closed)
    const weekendStatus = getUsMarketStatus(new Date("2026-12-19T15:00:00Z"));
    expect(weekendStatus.isOpen).toBe(false);
    expect(weekendStatus.minutesUntilChange).toBeGreaterThan(24 * 60);

    expect(formatMarketCountdown(134, "tr")).toBe("2s 14dk");
    expect(formatMarketCountdown(134, "en")).toBe("2h 14m");
  });
});

describe("portfolioHistory", () => {
  const row = {
    balance: 2_000_000_000_000_000_000n,
    change24h: 2.5,
    decimals: 18,
    liquidityUsd: 100_000,
    multiplier: 1,
    price: 150,
    pricePending: false,
    spark7d: [100, 120, 150],
    token: {
      contractAddress: "0x0000000000000000000000000000000000000001",
      iconUrl: null,
      name: "NVIDIA Corporation",
      symbol: "NVDAc"
    },
    tradable: true,
    transferPaused: false
  } as unknown as StockHoldingRow;

  it("computes weighted 7D portfolio curve and percent change", () => {
    const curve = buildPortfolio7dCurve([row]);
    expect(curve.points).toEqual([200, 240, 300]);
    expect(curve.changePercent).toBeCloseTo(50, 4);
  });

  it("builds valid CSV", () => {
    const books = {
      "0x0000000000000000000000000000000000000001": {
        costUsd: 220,
        qty: 2,
        realizedUsd: 10
      }
    };
    const csv = buildPortfolioPositionsCsv([row], books);
    expect(csv).toContain("Symbol,Name,Contract,Shares");
    expect(csv).toContain("NVDAc,NVIDIA Corporation");
    expect(csv).toContain("300.00");
  });
});
