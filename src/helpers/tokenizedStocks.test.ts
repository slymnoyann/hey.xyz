import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildStockCatalogRequestUrl,
  buildStockExplorerUrl,
  buildStockRequestUrl,
  buildStockSearchPath,
  buildStockSymbolsRequestUrl,
  buildTokenizedStockSymbolIndex,
  fetchTokenizedStockCatalog,
  filterTokenizedStockCatalog,
  formatStockSymbol,
  normalizeStockRange,
  resolveStockDisplayPrice,
  STOCK_DEFAULT_RANGE,
  TOKENIZED_STOCK_CATALOG_STALE_MS,
  TOKENIZED_STOCK_IDENTITY_STALE_MS,
  TOKENIZED_STOCK_STALE_MS,
  TOKENIZED_STOCK_TRANSIENT_STALE_MS,
  type TokenizedStock,
  type TokenizedStockCatalogToken,
  tokenizedStockCatalogQueryKey,
  tokenizedStockCatalogStaleTime,
  tokenizedStockStaleTime
} from "@/helpers/tokenizedStocks";
import { formatTranslation } from "@/i18n/formatTranslation";
import en from "@/i18n/locales/en";

const VITALIK = "0x4200000000000000000000000000000000000006";
const AAPLc = "0xb200000000000000000000C2e324d24d7eEcd1fb";

const buildStock = (price: TokenizedStock["price"]): TokenizedStock => ({
  changePercent: null,
  contractAddress: VITALIK,
  currency: "USD",
  hasSeries: true,
  iconUrl: null,
  isin: null,
  multiplier: 1,
  name: "Apple Inc.",
  price,
  range: "1D",
  series: [],
  symbol: "AAPLc",
  ticker: "AAPL",
  tickerAliases: [],
  tokenMarketCap: null,
  totalSupply: null
});

describe("normalizeStockRange", () => {
  it("uppercases a known range", () => {
    expect(normalizeStockRange("1m")).toBe("1M");
    expect(normalizeStockRange("5d")).toBe("5D");
    expect(normalizeStockRange("6m")).toBe("6M");
    expect(normalizeStockRange("5y")).toBe("5Y");
    expect(normalizeStockRange("max")).toBe("MAX");
  });

  it("falls back to the default range", () => {
    expect(normalizeStockRange("bogus")).toBe(STOCK_DEFAULT_RANGE);
    expect(normalizeStockRange(null)).toBe(STOCK_DEFAULT_RANGE);
  });

  it("defaults a fresh card to the monthly view", () => {
    expect(STOCK_DEFAULT_RANGE).toBe("1M");
    expect(normalizeStockRange(null)).toBe("1M");
  });
});

describe("request urls", () => {
  it("builds the catalog url", () => {
    expect(buildStockCatalogRequestUrl()).toBe("/stocks?catalog=1");
  });

  it("encodes symbol and range", () => {
    expect(buildStockRequestUrl("NFLXc", "1D")).toBe(
      "/stocks?symbol=NFLXc&range=1D"
    );
    expect(buildStockRequestUrl("A B", "1M")).toBe(
      "/stocks?symbol=A%20B&range=1M"
    );
  });

  /**
   * A post embed asks about its own cashtags instead of the whole market, so the
   * URL has to be canonical: sorted and deduped, or the query key would change
   * with the order the symbols happen to be written in and refetch for nothing.
   */
  it("builds a canonical batch URL", () => {
    expect(buildStockSymbolsRequestUrl(["NVDAc", "AMDC", "nvdac"])).toBe(
      "/stocks?symbols=AMDC%2CNVDAC"
    );
    expect(buildStockSymbolsRequestUrl(["  ", ""])).toBe("/stocks?symbols=");
  });
});

describe("buildTokenizedStockSymbolIndex", () => {
  const buildCatalogToken = (
    overrides: Partial<TokenizedStockCatalogToken> = {}
  ): TokenizedStockCatalogToken => ({
    contractAddress: VITALIK,
    hasPrice: true,
    hasSeries: true,
    iconUrl: null,
    isin: null,
    name: "Apple Inc.",
    price: null,
    symbol: "AAPLc",
    ticker: "AAPL",
    tickerAliases: [],
    ...overrides
  });

  const buildIndex = (tokens: TokenizedStockCatalogToken[]) =>
    buildTokenizedStockSymbolIndex({ ranges: ["1D"], tokens });

  it("keys tokens by uppercase symbol", () => {
    const index = buildIndex([buildCatalogToken()]);

    expect(index.get("AAPLC")?.symbol).toBe("AAPLc");
  });

  it("keys a token by each alias as well", () => {
    const alphabet = buildCatalogToken({
      name: "Alphabet Inc.",
      symbol: "GOOGLc",
      ticker: "GOOGL",
      tickerAliases: ["GOOG"]
    });
    const index = buildIndex([alphabet]);

    expect(index.get("GOOG")?.symbol).toBe("GOOGLc");
    expect(index.get("GOOGLC")?.symbol).toBe("GOOGLc");
  });

  /**
   * An alias is a fallback, not an override: if Coinbase lists the alias' bare
   * code itself, that listing owns the key. Pointing it at another company would
   * render the wrong name, chart, and trade link for the cashtag.
   */
  it("keeps a real symbol over an alias claiming the same key", () => {
    const index = buildIndex([
      buildCatalogToken({
        name: "Alphabet Inc.",
        symbol: "GOOGLc",
        ticker: "GOOGL",
        tickerAliases: ["GOOG"]
      }),
      buildCatalogToken({
        name: "Goog Co.",
        symbol: "GOOG",
        ticker: "GOOG"
      })
    ]);

    expect(index.get("GOOG")?.symbol).toBe("GOOG");
  });

  it("returns an empty index without a catalog", () => {
    expect(buildTokenizedStockSymbolIndex(null).size).toBe(0);
  });
});

describe("catalog query key", () => {
  /**
   * A catalog cached before `tickerAliases` existed is normalised to `[]`, so a
   * warm session would fail to resolve `$GOOG` until its 30-minute window
   * expired. The version makes the deploy cost one refetch instead.
   */
  it("carries a payload version next to the name", () => {
    const key = tokenizedStockCatalogQueryKey();

    expect(key[0]).toBe("tokenized-stock-catalog");
    expect(typeof key[1]).toBe("number");
    expect(key).toHaveLength(2);
  });

  it("is stable across calls so the cache is shared", () => {
    expect(tokenizedStockCatalogQueryKey()).toEqual(
      tokenizedStockCatalogQueryKey()
    );
  });
});

describe("buildStockExplorerUrl", () => {
  it("links the verified contract address on BaseScan", () => {
    expect(buildStockExplorerUrl(VITALIK)).toBe(
      `https://basescan.org/token/${VITALIK}`
    );
  });

  it("offers no outbound link at all for a malformed address", () => {
    expect(buildStockExplorerUrl("0x123")).toBeNull();
    expect(buildStockExplorerUrl("")).toBeNull();
  });
});

describe("resolveStockDisplayPrice", () => {
  const detailPrice = {
    source: "chainlink" as const,
    stale: false,
    updatedAt: "2026-09-25T19:00:00.000Z",
    value: 249.65
  };

  it("prefers the oracle quote when the detail payload has one", () => {
    expect(resolveStockDisplayPrice(detailPrice, 111)).toBe(detailPrice);
  });

  it("falls back to the catalog NAV so a card prices what the wallet prices", () => {
    expect(resolveStockDisplayPrice(null, 71.145)).toEqual({
      source: "coinbase",
      stale: false,
      updatedAt: null,
      value: 71.145
    });
  });

  it("reports no price when neither source has one", () => {
    expect(resolveStockDisplayPrice(null, null)).toBeNull();
  });

  it("ignores a non-finite catalog price", () => {
    expect(resolveStockDisplayPrice(null, Number.NaN)).toBeNull();
    expect(resolveStockDisplayPrice(null, Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe("formatStockSymbol", () => {
  it("adds the cashtag sigil", () => {
    expect(formatStockSymbol("NFLXc")).toBe("$NFLXc");
  });

  it("keeps an existing sigil", () => {
    expect(formatStockSymbol("$NFLXc")).toBe("$NFLXc");
  });
});

describe("buildStockSearchPath", () => {
  it("points at the posts search for that cashtag", () => {
    expect(buildStockSearchPath("CRCLc")).toBe("/search?q=%24CRCLc&type=posts");
  });
});

describe("stock search document meta", () => {
  const titleFor = (symbol: string) =>
    formatTranslation(en.search.stockDocumentTitle, { symbol: `$${symbol}` });
  const descriptionFor = (symbol: string, name: string) =>
    formatTranslation(en.search.stockDocumentDescription, {
      name,
      symbol: `$${symbol}`
    });

  it("keeps the shortest and longest catalog copy inside the SEO ranges", () => {
    const samples = [
      titleFor("Uc"),
      titleFor("GOOGLc"),
      descriptionFor("Uc", "Unity Software Inc."),
      descriptionFor("SPCXc", "Space Exploration Technologies Corp."),
      descriptionFor("METAc", "Meta Platforms, Inc.")
    ];

    for (const [index, value] of samples.entries()) {
      const isTitle = index < 2;
      expect(value.length).toBeGreaterThanOrEqual(isTitle ? 30 : 50);
      expect(value.length).toBeLessThanOrEqual(isTitle ? 60 : 160);
    }
  });
});

describe("filterTokenizedStockCatalog", () => {
  const buildToken = (
    overrides: Partial<TokenizedStockCatalogToken>
  ): TokenizedStockCatalogToken => ({
    contractAddress: AAPLc,
    hasPrice: true,
    hasSeries: true,
    iconUrl: null,
    isin: null,
    name: "Apple Inc.",
    price: null,
    symbol: "AAPLc",
    ticker: "AAPL",
    tickerAliases: [],
    ...overrides
  });

  const catalog = [
    buildToken({ name: "Tesla Inc.", symbol: "TSLAc", ticker: "TSLA" }),
    buildToken({
      isin: "US0378331005",
      name: "Apple Inc.",
      symbol: "AAPLc",
      ticker: "AAPL"
    }),
    buildToken({ name: "Netflix Inc", symbol: "NFLXc", ticker: "NFLX" })
  ];

  it("opens on the stocks most money trades in, then the alphabet", () => {
    const traded = [
      ...catalog,
      buildToken({ liquidityUsd: 9e6, symbol: "NVDAc", ticker: "NVDA" })
    ];

    expect(
      filterTokenizedStockCatalog(traded, "").map((t) => t.ticker)
    ).toEqual(["NVDA", "AAPL", "NFLX", "TSLA"]);
  });

  it("puts the ticker somebody typed above names that contain it", () => {
    const rows = [
      buildToken({
        liquidityUsd: 9e6,
        name: "Atom Holdings",
        symbol: "ATMHc",
        ticker: "ATMH"
      }),
      buildToken({ name: "Tomra", symbol: "TOMc", ticker: "TOM" }),
      buildToken({ name: "AT&T Inc.", symbol: "Tc", ticker: "T" })
    ];

    expect(filterTokenizedStockCatalog(rows, "t").map((t) => t.ticker)).toEqual(
      ["T", "TOM", "ATMH"]
    );
  });

  it("keeps the whole catalog ticker-sorted for an empty query", () => {
    expect(
      filterTokenizedStockCatalog(catalog, "   ").map((t) => t.ticker)
    ).toEqual(["AAPL", "NFLX", "TSLA"]);
  });

  it("matches name, ticker, cashtag, and ISIN regardless of case", () => {
    const symbolsFor = (query: string) =>
      filterTokenizedStockCatalog(catalog, query).map((t) => t.symbol);

    expect(symbolsFor("tesla")).toEqual(["TSLAc"]);
    expect(symbolsFor("nflx")).toEqual(["NFLXc"]);
    expect(symbolsFor("$AAPLc")).toEqual(["AAPLc"]);
    expect(symbolsFor("US0378331005")).toEqual(["AAPLc"]);
  });

  it("matches a token by an alias it answers to", () => {
    const withAlias = [
      ...catalog,
      buildToken({
        name: "Alphabet Inc.",
        symbol: "GOOGLc",
        ticker: "GOOGL",
        tickerAliases: ["GOOG"]
      })
    ];

    expect(
      filterTokenizedStockCatalog(withAlias, "$GOOG").map((t) => t.symbol)
    ).toEqual(["GOOGLc"]);
  });

  it("ignores the cashtag sigil on its own", () => {
    expect(
      filterTokenizedStockCatalog(catalog, "$").map((t) => t.ticker)
    ).toEqual(["AAPL", "NFLX", "TSLA"]);
  });

  it("returns nothing when no field matches", () => {
    expect(filterTokenizedStockCatalog(catalog, "zzzz")).toEqual([]);
  });

  it("does not mutate the caller's catalog", () => {
    const input = [...catalog];
    filterTokenizedStockCatalog(input, "");

    expect(input.map((t) => t.ticker)).toEqual(["TSLA", "AAPL", "NFLX"]);
  });
});

describe("tokenized stock stale times", () => {
  it("caches a priced stock with a chart briefly", () => {
    expect(
      tokenizedStockStaleTime({
        state: {
          data: {
            ...buildStock({
              source: "coinbase",
              stale: false,
              updatedAt: null,
              value: 341.5
            }),
            series: [
              { t: 1, v: 340 },
              { t: 2, v: 341.5 }
            ]
          },
          status: "success"
        }
      })
    ).toBe(TOKENIZED_STOCK_STALE_MS);
  });

  it("refetches soon when a feed returns almost no rounds", () => {
    expect(
      tokenizedStockStaleTime({
        state: {
          data: buildStock({
            source: "coinbase",
            stale: false,
            updatedAt: null,
            value: 341.5
          }),
          status: "success"
        }
      })
    ).toBe(TOKENIZED_STOCK_TRANSIENT_STALE_MS);
  });

  it("caches an identity card longer", () => {
    expect(
      tokenizedStockStaleTime({
        state: {
          data: { ...buildStock(null), hasSeries: false },
          status: "success"
        }
      })
    ).toBe(TOKENIZED_STOCK_IDENTITY_STALE_MS);
  });

  it("retries errors sooner", () => {
    expect(tokenizedStockStaleTime({ state: { status: "error" } })).toBe(
      TOKENIZED_STOCK_TRANSIENT_STALE_MS
    );
  });

  it("holds the catalog longer than a price", () => {
    const catalogStale = tokenizedStockCatalogStaleTime({
      state: { data: {}, status: "success" }
    });

    expect(catalogStale).toBe(TOKENIZED_STOCK_CATALOG_STALE_MS);
    expect(catalogStale).toBeGreaterThan(TOKENIZED_STOCK_STALE_MS);
  });
});

describe("fetchTokenizedStockCatalog", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const stubCatalog = (tokens: unknown[]) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: async () => ({ ranges: ["1D"], tokens }),
        ok: true,
        status: 200
      })
    );
  };

  const baseToken = {
    contractAddress: AAPLc,
    hasPrice: true,
    hasSeries: true,
    iconUrl: null,
    isin: null,
    name: "Apple Inc.",
    price: 341.51,
    symbol: "AAPLc",
    ticker: "AAPL"
  };

  it("carries the price the balance list values holdings with", async () => {
    stubCatalog([baseToken]);

    const catalog = await fetchTokenizedStockCatalog();

    expect(catalog?.tokens[0]?.price).toBe(341.51);
  });

  /**
   * A payload cached before the catalog carried prices would leave `price`
   * undefined, which the type forbids and which would format as `$NaN`.
   */
  it("coerces a missing or unusable price to null", async () => {
    stubCatalog([
      { ...baseToken, price: undefined },
      { ...baseToken, price: Number.NaN },
      { ...baseToken, price: "341.51" },
      { ...baseToken, price: null }
    ]);

    const catalog = await fetchTokenizedStockCatalog();

    expect(catalog?.tokens.map((token) => token.price)).toEqual([
      null,
      null,
      null,
      null
    ]);
  });

  /**
   * The catalog response is `private, max-age=15`, so a normal read may reuse
   * that body. A follow-up for a price the walk has not reached yet has to opt
   * out, or it would replay the same pending payload.
   */
  it("reuses the short catalog cache unless a caller opts out", async () => {
    stubCatalog([baseToken]);

    await fetchTokenizedStockCatalog();
    await fetchTokenizedStockCatalog(undefined, "no-store");

    expect(vi.mocked(fetch)).toHaveBeenNthCalledWith(
      1,
      "/stocks?catalog=1",
      expect.objectContaining({ cache: "default" })
    );
    expect(vi.mocked(fetch)).toHaveBeenNthCalledWith(
      2,
      "/stocks?catalog=1",
      expect.objectContaining({ cache: "no-store" })
    );
  });

  it("keeps a pending price and treats a missing flag as settled", async () => {
    stubCatalog([
      { ...baseToken, price: null, pricePending: true },
      { ...baseToken, price: null }
    ]);

    const catalog = await fetchTokenizedStockCatalog();

    expect(catalog?.tokens.map((token) => token.pricePending)).toEqual([
      true,
      false
    ]);
  });

  it("returns null for a malformed catalog", async () => {
    stubCatalog([]);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: async () => ({ tokens: "nope" }),
        ok: true,
        status: 200
      })
    );

    await expect(fetchTokenizedStockCatalog()).resolves.toBeNull();
  });
});
