import { describe, expect, it } from "vitest";
import {
  resolveStockTradeAvailability,
  STOCK_TRADE_LOCK_HINT_KEYS
} from "@/helpers/tokenizedStockTrade/tradeAvailability";

describe("resolveStockTradeAvailability", () => {
  it("trades once the catalog has priced the token and quoting is configured", () => {
    expect(
      resolveStockTradeAvailability({ canQuote: true, hasPrice: true })
    ).toBe("available");
  });

  /**
   * The buttons stay on screen and inert rather than disappearing, so a token
   * Coinbase prices later re-enables them on its own.
   */
  it("waits for a price before offering a trade", () => {
    expect(
      resolveStockTradeAvailability({ canQuote: true, hasPrice: false })
    ).toBe("awaitingPrice");
  });

  it("locks trading when the build has no quote proxy", () => {
    expect(
      resolveStockTradeAvailability({ canQuote: false, hasPrice: true })
    ).toBe("unavailable");
  });

  /**
   * A paused TRANSFER reverts every swap leg, so no price or proxy can make a
   * trade settle; the row has to say so instead of waiting.
   */
  it("locks trading while transfers are paused, ahead of every other reason", () => {
    expect(
      resolveStockTradeAvailability({
        canQuote: true,
        hasPrice: true,
        transferPaused: true
      })
    ).toBe("transferPaused");
    expect(
      resolveStockTradeAvailability({
        canQuote: false,
        hasPrice: false,
        transferPaused: true
      })
    ).toBe("transferPaused");
  });

  it("waits for the price rather than blaming the proxy", () => {
    expect(
      resolveStockTradeAvailability({ canQuote: false, hasPrice: false })
    ).toBe("awaitingPrice");
  });
});

describe("STOCK_TRADE_LOCK_HINT_KEYS", () => {
  it("explains every locked state, in a long and a short form", () => {
    expect(Object.keys(STOCK_TRADE_LOCK_HINT_KEYS).sort()).toEqual([
      "awaitingPrice",
      "transferPaused",
      "unavailable"
    ]);

    for (const keys of Object.values(STOCK_TRADE_LOCK_HINT_KEYS)) {
      expect(keys.long).toMatch(/^tokenizedStock\./);
      expect(keys.short).toMatch(/^tokenizedStock\./);
      expect(keys.short).not.toBe(keys.long);
    }
  });
});
