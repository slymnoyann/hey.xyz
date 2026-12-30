import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  isKnownNonStockCashtag,
  mergeResolvedStockTokens,
  persistStockCatalog,
  persistStockResolution,
  readKnownStockTokens,
  resetPersistedStockIndexForTests,
  resolveKnownStockCashtags
} from "@/helpers/tokenizedStockIndexCache";
import type { TokenizedStockCatalogToken } from "@/helpers/tokenizedStocks";

const token = (
  symbol: string,
  overrides: Partial<TokenizedStockCatalogToken> = {}
): TokenizedStockCatalogToken => ({
  contractAddress: `0x${symbol.toLowerCase().padEnd(40, "0").slice(0, 40)}`,
  hasPrice: true,
  hasSeries: true,
  iconUrl: null,
  isin: null,
  name: `${symbol} name`,
  price: 12.5,
  symbol,
  ticker: symbol.replace(/c$/, "").toUpperCase(),
  tickerAliases: [],
  ...overrides
});

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    removeItem: (key: string) => store.delete(key),
    setItem: (key: string, value: string) => store.set(key, value)
  });
  vi.stubGlobal("window", {});
  resetPersistedStockIndexForTests();
});

describe("persistStockResolution", () => {
  it("remembers a resolved token under its symbol and ticker", () => {
    persistStockResolution({
      asked: ["AMDC"],
      tokens: [token("AMDc")]
    });

    const known = readKnownStockTokens();

    expect(known.get("AMDC")?.contractAddress).toBe(
      token("AMDc").contractAddress
    );
    expect(known.get("AMD")?.symbol).toBe("AMDc");
  });

  /**
   * The price rides along so a returning visitor's card prints a number on the
   * first frame; it is labelled once the entry is old, never dropped.
   */
  it("keeps the price but labels it once the entry is old", () => {
    persistStockResolution({ asked: ["AMDC"], tokens: [token("AMDc")] });

    expect(readKnownStockTokens().get("AMDC")?.price).toBe(12.5);
    expect(readKnownStockTokens().get("AMDC")?.name).toBe("AMDc name");

    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 60 * 60 * 1000);

    expect(readKnownStockTokens().get("AMDC")?.price).toBe(12.5);
    expect(readKnownStockTokens().get("AMDC")?.priceIsStale).toBe(true);

    vi.useRealTimers();
  });

  it("remembers a cashtag that is not a stock", () => {
    persistStockResolution({ asked: ["ETH"], tokens: [] });

    expect(isKnownNonStockCashtag("ETH")).toBe(true);
    expect(isKnownNonStockCashtag("eth")).toBe(true);
    expect(isKnownNonStockCashtag("BTC")).toBe(false);
  });

  it("does not call a bare ticker a miss when its cased symbol answered", () => {
    persistStockResolution({
      asked: ["NFLX", "NFLXC"],
      tokens: [token("NFLXc")]
    });

    expect(isKnownNonStockCashtag("NFLX")).toBe(false);
  });
});

describe("resolveKnownStockCashtags", () => {
  const seed = () =>
    persistStockResolution({
      asked: ["AMDC"],
      tokens: [token("AMDc")]
    });

  it("answers a stored cashtag without a request", () => {
    seed();

    const { tokens, unresolved } = resolveKnownStockCashtags(["AMDc"]);

    expect(tokens.map((entry) => entry.symbol)).toEqual(["AMDc"]);
    expect(unresolved).toEqual([]);
  });

  it("asks only about cashtags with no stored answer", () => {
    seed();

    const { tokens, unresolved } = resolveKnownStockCashtags(["AMDC", "NVDAc"]);

    expect(tokens.map((entry) => entry.symbol)).toEqual(["AMDc"]);
    expect(unresolved).toEqual(["NVDAC"]);
  });

  /** `$ETH` repeated across a feed must not cost a request each time. */
  it("skips a cashtag remembered as a non-stock", () => {
    persistStockResolution({ asked: ["ETH"], tokens: [] });

    expect(resolveKnownStockCashtags(["ETH"]).unresolved).toEqual([]);
  });

  it("dedupes by contract so $AAPL and $AAPLc cannot stack a card", () => {
    seed();

    const { tokens } = resolveKnownStockCashtags(["AMD", "AMDc"]);

    expect(tokens).toHaveLength(1);
  });

  it("returns nothing for an empty list", () => {
    expect(resolveKnownStockCashtags([])).toEqual({
      tokens: [],
      unresolved: []
    });
  });
});

describe("resolveKnownStockCashtags with the whole market stored", () => {
  const market = () =>
    persistStockCatalog({
      ranges: [],
      tokens: [
        token("AMDc"),
        token("GOOGLc", { ticker: "GOOGL", tickerAliases: ["GOOG"] })
      ]
    });

  it("answers from it, and asks nothing about a tag it lacks", () => {
    market();
    resetPersistedStockIndexForTests();

    const { tokens, unresolved } = resolveKnownStockCashtags([
      "AMDC",
      "GOOG",
      "ETH",
      "AM"
    ]);

    expect(tokens.map(({ symbol }) => symbol)).toEqual(["AMDc", "GOOGLc"]);
    expect(unresolved).toEqual([]);
  });

  it("prefers a stock resolved since, whose price is newer", () => {
    market();
    persistStockResolution({
      asked: ["AMDC"],
      tokens: [token("AMDc", { price: 20 })]
    });

    expect(resolveKnownStockCashtags(["AMDC"]).tokens[0]?.price).toBe(20);
  });

  it("labels its prices once it is no longer fresh, and forgets it in a day", () => {
    vi.useFakeTimers();

    try {
      market();
      expect(
        resolveKnownStockCashtags(["AMDC"]).tokens[0]?.priceIsStale
      ).toBeUndefined();

      vi.advanceTimersByTime(20 * 60 * 1000);
      expect(resolveKnownStockCashtags(["AMDC"]).tokens[0]?.priceIsStale).toBe(
        true
      );

      vi.advanceTimersByTime(12 * 60 * 60 * 1000);
      resetPersistedStockIndexForTests();
      expect(resolveKnownStockCashtags(["AMDC"]).unresolved).toEqual(["AMDC"]);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("mergeResolvedStockTokens", () => {
  it("prefers the fetched row for a contract answered twice, keeping local order", () => {
    const merged = mergeResolvedStockTokens(
      [token("AMDc")],
      [token("NVDAc"), token("AMDc", { name: "fetched" })]
    );

    expect(merged.map((entry) => entry.symbol)).toEqual(["AMDc", "NVDAc"]);
    expect(merged[0]?.name).toBe("fetched");
  });
});
