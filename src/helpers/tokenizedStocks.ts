/**
 * Client data layer for Coinbase Tokenized Stocks (B20 on Base).
 *
 * All chain reads happen in the same-origin `/stocks` proxy: the client only
 * ever fetches JSON, so `viem` and RPC endpoints stay out of the bundle
 * (docs/perf-js.md). The shape below mirrors `public/og/tokenizedStocks.inc.php`,
 * which is the only implementation of the route.
 */

export const STOCK_RANGES = [
  "1D",
  "5D",
  "1M",
  "6M",
  "YTD",
  "1Y",
  "5Y",
  "MAX"
] as const;
export type StockRange = (typeof STOCK_RANGES)[number];
/**
 * Ranges worth warming in the background on a stock's page. The long ones are
 * daily/weekly/monthly closes the reader asks for far less often, so they load
 * on demand.
 */
export const STOCK_PREFETCH_RANGES: readonly StockRange[] = ["1D", "5D", "1M"];
/**
 * Monthly is the default view: a month of six-hour buckets always has shape and
 * spans enough history to read as a trend. Mirrored by the server and the
 * unfurl path.
 */
export const STOCK_DEFAULT_RANGE: StockRange = "1M";

/** Regulation S notice and compliance details live on Base's own page. */
export const STOCK_COMPLIANCE_URL = "https://www.base.org/stocks";
/**
 * Where someone short on dollars, or on ETH for the network fee, is sent: our own
 * bridge, with what is missing already picked. It used to be a page of the Base
 * docs, a list of other people's bridges to start over on.
 */
export const STOCK_ADD_USDC_PATH = "/bridge/base";
export const STOCK_ADD_ETH_PATH = "/bridge/base?token=eth";
/** Native USDC on Base — the quote asset of every live stock pool. */
export const STOCK_BASE_USDC_URL =
  "https://basescan.org/token/0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

export const TOKENIZED_STOCK_CATALOG_STALE_MS = 30 * 60 * 1000;
export const TOKENIZED_STOCK_STALE_MS = 60 * 1000;
/** Identity cards and unknown symbols change rarely, so they cache longer. */
export const TOKENIZED_STOCK_IDENTITY_STALE_MS = 5 * 60 * 1000;
export const TOKENIZED_STOCK_TRANSIENT_STALE_MS = 30 * 1000;
/**
 * Generous relative to the unfurl budget: a cold chart series walks RPC rounds
 * server-side, and a cold catalog then walks a quote per unpriced contract
 * against a host that takes roughly ten seconds for the set. The card must not
 * give up before either answer lands.
 */
export const TOKENIZED_STOCK_TIMEOUT_MS = 20_000;

export interface TokenizedStockCatalogToken {
  /**
   * Percent change against the server's price snapshot from about 24 hours
   * ago. Absent until the server has recorded a day of history.
   */
  change24h?: number | null;
  contractAddress: string;
  hasPrice: boolean;
  hasSeries: boolean;
  iconUrl: string | null;
  isin: string | null;
  /**
   * Pool liquidity on Base in USD (DexScreener, summed across active pools).
   * Absent until the server's liquidity snapshot has been populated.
   */
  liquidityUsd?: number | null;
  /**
   * Token units to underlying shares (the B20 UI multiplier). Omitted while it
   * is 1, so read it through `normalizeStockMultiplier`.
   */
  multiplier?: number;
  name: string;
  /**
   * Published NAV per share in USD, or null when Coinbase has published no
   * price. Carried on the catalog so a balance list can value every token in
   * one request instead of one price request per token.
   */
  price: number | null;
  /**
   * True only while Relay has not answered this contract yet. A null price
   * without this flag is settled: Coinbase and Relay both have no number, and
   * the row must not say it is still waiting.
   */
  pricePending?: boolean;
  /**
   * Set when `price` is not current: by the server when the Coinbase NAV is
   * past its staleness bound, or by the client when the price came from the
   * persisted index and is past its freshness window. Either way the card
   * prints it with the "last close" notice instead of presenting it as live.
   */
  priceIsStale?: boolean;
  /**
   * One price per day for the last week, oldest first, ending with `price`.
   * Absent until the server holds at least three days of snapshots.
   */
  spark7d?: number[];
  symbol: string;
  ticker: string;
  /** Has any pool liquidity on Base. False for tokens with no pool. */
  tradable?: boolean;
  /**
   * Coinbase has paused TRANSFER on the token contract, so every swap leg would
   * revert. Absent when transfers are open.
   */
  transferPaused?: boolean;
  /**
   * Cashtags this token answers to besides `symbol` and `ticker`. Empty for
   * every token that trades under one code; `GOOG` lands here for `GOOGLc`,
   * whose class Coinbase lists under a different code.
   */
  tickerAliases: string[];
}

export interface TokenizedStockCatalog {
  ranges: string[];
  tokens: TokenizedStockCatalogToken[];
}

export type TokenizedStockSymbolIndex = Map<string, TokenizedStockCatalogToken>;

export interface TokenizedStockPrice {
  /** `yahoo`: no NAV or Chainlink round, so the underlying share x multiplier. */
  source: "coinbase" | "chainlink" | "yahoo";
  stale: boolean;
  updatedAt: string | null;
  value: number;
}

/**
 * Key figures for the stock page. Share figures (Yahoo) are scaled to one
 * token; pool figures (GeckoTerminal) describe the token's own market on Base.
 * Every field is null when its source has not answered.
 */
export interface TokenizedStockStats {
  dayHigh: number | null;
  dayLow: number | null;
  /** The token's DEX price on Base. */
  dexPriceUsd: number | null;
  liquidityUsd: number | null;
  /**
   * How far the Base pool price sits from the token's reference value, in
   * percent: positive is a premium. Null for shallow pools or wild gaps.
   */
  premiumPercent: number | null;
  previousClose: number | null;
  volume24hUsd: number | null;
  yearHigh: number | null;
  yearLow: number | null;
}

export interface TokenizedStockSeriesPoint {
  t: number;
  v: number;
}

export interface TokenizedStock {
  /**
   * Change across the plotted series, in percent, relative to its first point.
   * It describes the window the chart is showing, so the number moves with the
   * selected range instead of always reporting 24 hours.
   */
  changePercent: number | null;
  contractAddress: string;
  currency: string;
  hasSeries: boolean;
  iconUrl: string | null;
  isin: string | null;
  multiplier: number | null;
  name: string;
  price: TokenizedStockPrice | null;
  range: string;
  series: TokenizedStockSeriesPoint[];
  /**
   * Where `series` came from: Coinbase's Chainlink feed, or, for a token with
   * no feed, the underlying share's price from Yahoo Finance scaled by the
   * multiplier. Absent on payloads cached before the fallback existed.
   */
  seriesSource?: "chainlink" | "underlying" | null;
  symbol: string;
  ticker: string;
  tickerAliases: string[];
  tokenMarketCap: number | null;
  totalSupply: number | null;
  /** TRANSFER is paused on the contract. Absent on payloads cached before it. */
  transferPaused?: boolean;
  /** Exchange ticker of the share an `underlying` series follows (`UL`). */
  underlyingTicker?: string | null;
  /** Absent on payloads cached before the stats existed. */
  stats?: TokenizedStockStats | null;
}

const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

export const isStockRange = (value: string): value is StockRange =>
  (STOCK_RANGES as readonly string[]).includes(value);

export const normalizeStockRange = (
  value: string | null | undefined
): StockRange => {
  const upper = String(value ?? "")
    .trim()
    .toUpperCase();

  return isStockRange(upper) ? upper : STOCK_DEFAULT_RANGE;
};

/** Never bare: a browser opening `/stocks` itself is sent to the stock page. */
export const buildStockCatalogRequestUrl = (): string => "/stocks?catalog=1";

export const buildStockFastCatalogRequestUrl = (): string => "/stocks?fast=1";

export const buildStockRequestUrl = (
  symbol: string,
  range: StockRange
): string =>
  `/stocks?symbol=${encodeURIComponent(symbol)}&range=${encodeURIComponent(range)}`;

/**
 * Rows for the named cashtags only, so a post embed can recognise its cashtags
 * without waiting for the market-wide catalog (whose price phase walks every
 * unpriced contract). Sorted and deduped so the query key is stable.
 */
export const buildStockSymbolsRequestUrl = (
  symbols: readonly string[]
): string => {
  const unique = [
    // Uppercase first, then dedupe: `NVDAc` and `nvdac` are the same token, and
    // dedupe-before-casing would ask for it twice.
    ...new Set(
      symbols.map((symbol) => symbol.trim().toUpperCase()).filter(Boolean)
    )
  ].sort();

  return `/stocks?symbols=${encodeURIComponent(unique.join(","))}`;
};

/**
 * Symbol index for cashtag resolution. Aliases are written after every real
 * symbol and only into keys still free, so a token Coinbase later lists under an
 * alias' own name is never shadowed by the alias pointing elsewhere.
 */
export const buildTokenizedStockSymbolIndex = (
  catalog: TokenizedStockCatalog | null
): TokenizedStockSymbolIndex => {
  const index: TokenizedStockSymbolIndex = new Map();
  const tokens = catalog?.tokens ?? [];

  for (const token of tokens) {
    index.set(token.symbol.toUpperCase(), token);
  }

  for (const token of tokens) {
    for (const alias of token.tickerAliases) {
      if (!index.has(alias)) {
        index.set(alias, token);
      }
    }
  }

  return index;
};

/**
 * Block-explorer page for a tokenized stock contract. Trading happens in Hey on
 * Base, so this is the only outbound link a stock card or holding row offers: a
 * malformed address resolves to null so a row can never link the wrong
 * contract.
 */
export const buildStockExplorerUrl = (
  contractAddress: string
): string | null =>
  EVM_ADDRESS_PATTERN.test(contractAddress)
    ? `https://basescan.org/token/${contractAddress}`
    : null;

export const formatStockSymbol = (symbol: string): string =>
  symbol.startsWith("$") ? symbol : `$${symbol}`;

/** Coinbase's artwork for a symbol the catalog is not at hand for. */
export const buildStockIconUrl = (symbol: string): string =>
  `https://api.coinbase.com/v1/tokenized-stocks/images/${encodeURIComponent(symbol.replace("$", ""))}.png`;

/** Search URL for one catalog symbol. The page is noindex; `/stock/{symbol}` is the sitemap URL. */
export const buildStockSearchPath = (symbol: string): string =>
  `/search?q=${encodeURIComponent(formatStockSymbol(symbol))}&type=posts`;

/** Detail page for one catalog symbol. Stays under `/stock` so the tab stays put. */
export const buildStockDetailPath = (symbol: string): string =>
  `/stock/${encodeURIComponent(symbol.replace(/^\$/, ""))}`;

/**
 * The price a card should print.
 *
 * The detail payload only carries a quote when Coinbase publishes an oracle
 * series for the token, but the catalog's NAV covers every token and is the
 * number the wallet's holding rows already show. Falling back to it keeps the
 * two surfaces from disagreeing about the same token — a card that claimed "no
 * price" for a symbol the wallet happily valued, and a buy button that stayed
 * locked on a token that had a pool to trade against.
 *
 * The NAV carries no per-share timestamp, so `updatedAt` is null and the header
 * drops its "updated" line, exactly as the holding rows do.
 */
export const resolveStockDisplayPrice = (
  detailPrice: TokenizedStockPrice | null,
  catalogPrice: number | null,
  catalogPriceIsStale = false
): TokenizedStockPrice | null => {
  if (detailPrice) {
    return detailPrice;
  }

  if (typeof catalogPrice !== "number" || !Number.isFinite(catalogPrice)) {
    return null;
  }

  return {
    source: "coinbase",
    stale: catalogPriceIsStale,
    updatedAt: null,
    value: catalogPrice
  };
};

/** How well a token answers a search: its own ticker, its beginning, the rest. */
const matchRank = (
  { symbol, ticker, tickerAliases }: TokenizedStockCatalogToken,
  needle: string
): number => {
  const names = [ticker, symbol, ...tickerAliases].map((name) =>
    name.toLowerCase()
  );

  return names.includes(needle)
    ? 0
    : names.some((name) => name.startsWith(needle))
      ? 1
      : 2;
};

/**
 * Rows for the composer's stock picker. Without a query the stocks most money
 * trades in come first, so the companies people look for are there without
 * typing; the alphabet opened on "A, AA, AAL". A query is matched against every
 * field a reader might remember (`Apple`, `aapl`, `$AAPLc`, the ISIN), the
 * ticker itself first. A leading `$` is dropped so pasting a full cashtag still
 * matches, mirroring `stockCashtagSymbolCandidates`.
 */
export const filterTokenizedStockCatalog = (
  tokens: readonly TokenizedStockCatalogToken[],
  query: string
): TokenizedStockCatalogToken[] => {
  const needle = query.trim().replace(/^\$+/, "").toLowerCase();
  const matches = needle
    ? tokens.filter((token) =>
        [
          token.ticker,
          token.symbol,
          token.name,
          token.isin ?? "",
          ...token.tickerAliases
        ].some((field) => field.toLowerCase().includes(needle))
      )
    : tokens;

  return matches.toSorted(
    (left, right) =>
      (needle ? matchRank(left, needle) - matchRank(right, needle) : 0) ||
      (right.liquidityUsd ?? 0) - (left.liquidityUsd ?? 0) ||
      left.ticker.localeCompare(right.ticker, "en")
  );
};

const fetchStockJson = async <T>(
  url: string,
  signal?: AbortSignal,
  cache: RequestCache = "no-store"
): Promise<T | null> => {
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => {
    timeoutController.abort();
  }, TOKENIZED_STOCK_TIMEOUT_MS);
  const handleQueryAbort = () => {
    timeoutController.abort();
  };

  signal?.addEventListener("abort", handleQueryAbort, { once: true });

  try {
    const response = await fetch(url, {
      /**
       * Charts stay `no-store`: a reload has to be able to move a series. The
       * catalog passes `default` because its response is `private, max-age=15`,
       * the same window the server already reuses on disk.
       */
      cache,
      headers: { accept: "application/json" },
      method: "GET",
      signal: timeoutController.signal
    });

    if (response.status === 400) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Stock request failed (${response.status})`);
    }

    return (await response.json()) as T;
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    if (timeoutController.signal.aborted) {
      throw new Error(
        `Stock request timed out (${TOKENIZED_STOCK_TIMEOUT_MS}ms)`
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", handleQueryAbort);
  }
};

export const normalizeCatalogPayload = (
  payload: TokenizedStockCatalog | null
): TokenizedStockCatalog | null => {
  if (!payload || !Array.isArray(payload.tokens)) {
    return null;
  }

  return {
    ranges: Array.isArray(payload.ranges) ? payload.ranges : [...STOCK_RANGES],
    // A cached payload from before the catalog carried prices would leave
    // `price` undefined, which the type does not allow, so coerce it here. The
    // same goes for `tickerAliases`, added after the first catalogs were cached.
    tokens: payload.tokens.map((token) => ({
      ...token,
      change24h:
        typeof token.change24h === "number" && Number.isFinite(token.change24h)
          ? token.change24h
          : null,
      liquidityUsd:
        typeof token.liquidityUsd === "number" &&
        Number.isFinite(token.liquidityUsd)
          ? token.liquidityUsd
          : null,
      price:
        typeof token.price === "number" && Number.isFinite(token.price)
          ? token.price
          : null,
      pricePending: token.pricePending === true,
      spark7d: Array.isArray(token.spark7d)
        ? token.spark7d.filter(
            (point): point is number =>
              typeof point === "number" && Number.isFinite(point)
          )
        : undefined,
      tickerAliases: Array.isArray(token.tickerAliases)
        ? token.tickerAliases
        : [],
      tradable: token.tradable === true
    }))
  };
};

export const fetchTokenizedStockCatalog = async (
  signal?: AbortSignal,
  cache: RequestCache = "default"
): Promise<TokenizedStockCatalog | null> => {
  const payload = await fetchStockJson<TokenizedStockCatalog>(
    buildStockCatalogRequestUrl(),
    signal,
    cache
  );

  return normalizeCatalogPayload(payload);
};

/**
 * Fast catalog for the composer stock picker: skips the server's 10s upstream
 * Relay/LI.FI price walk for unpriced wrappers while still returning every
 * listed stock, its Coinbase NAV, and any cached fallback prices.
 */
export const fetchTokenizedStockPickerCatalog = async (
  signal?: AbortSignal,
  cache: RequestCache = "default"
): Promise<TokenizedStockCatalog | null> => {
  const payload = await fetchStockJson<TokenizedStockCatalog>(
    buildStockFastCatalogRequestUrl(),
    signal,
    cache
  );

  return normalizeCatalogPayload(payload);
};

export const fetchTokenizedStock = async (
  symbol: string,
  range: StockRange,
  signal?: AbortSignal
): Promise<TokenizedStock | null> => {
  const payload = await fetchStockJson<{ stock?: TokenizedStock | null }>(
    buildStockRequestUrl(symbol, range),
    signal
  );

  return payload?.stock ?? null;
};

/**
 * The subset of the catalog that a set of cashtags names, plus the full detail
 * (price and series) for each matched token at the default range.
 *
 * The catalog rows and the detail used to be two round trips: the cashtag
 * resolution answered first, and only then could the card fetch its series. The
 * server now bundles the default-range detail into this one response, so a card
 * can draw its chart from a single request instead of two.
 */
export interface TokenizedStockSymbolsResponse {
  tokens: TokenizedStockCatalogToken[];
  /** Full detail payloads keyed by canonical symbol (default range). */
  stocks: Record<string, TokenizedStock>;
}

export const fetchTokenizedStockSymbols = async (
  symbols: readonly string[],
  signal?: AbortSignal
): Promise<TokenizedStockSymbolsResponse> => {
  const payload = await fetchStockJson<{
    tokens?: TokenizedStockCatalogToken[];
    stocks?: Record<string, TokenizedStock>;
  }>(buildStockSymbolsRequestUrl(symbols), signal);

  const rawTokens = Array.isArray(payload?.tokens) ? payload.tokens : [];
  const tokens = rawTokens.map((token) => ({
    ...token,
    price:
      typeof token.price === "number" && Number.isFinite(token.price)
        ? token.price
        : null,
    tickerAliases: Array.isArray(token.tickerAliases) ? token.tickerAliases : []
  }));

  return { stocks: payload?.stocks ?? {}, tokens };
};

export const tokenizedStockCatalogStaleTime = (query: {
  state: { data?: unknown; status?: string };
}): number =>
  query.state.status === "error"
    ? TOKENIZED_STOCK_TRANSIENT_STALE_MS
    : TOKENIZED_STOCK_CATALOG_STALE_MS;

export const tokenizedStockStaleTime = (query: {
  state: { data?: TokenizedStock | null; status?: string };
}): number => {
  if (query.state.status === "error") {
    return TOKENIZED_STOCK_TRANSIENT_STALE_MS;
  }

  const stock = query.state.data;

  // A feed that answered with a price but almost no rounds is a soft failure
  // (RPC throttle), not a quiet market — refetch soon so the dashed level does
  // not stick for a full minute.
  if (
    stock?.hasSeries &&
    (!Array.isArray(stock.series) || stock.series.length < 2)
  ) {
    return TOKENIZED_STOCK_TRANSIENT_STALE_MS;
  }

  return stock?.price
    ? TOKENIZED_STOCK_STALE_MS
    : TOKENIZED_STOCK_IDENTITY_STALE_MS;
};

/** One retry: a 400/404 is a definitive "not a stock" and never retries. */
export const shouldRetryTokenizedStock = (failureCount: number): boolean =>
  failureCount < 1;

/**
 * Bumped whenever the catalog payload gains or renames a field, or its scope
 * changes. A session that loaded the catalog before a deploy keeps it for its
 * full staleTime (30 minutes) and a missing field is coerced to a default, so
 * without a version the new field would silently do nothing there instead of
 * costing one refetch.
 *
 * v2: `tickerAliases`.
 * v3: the full market (the API used to truncate at its first 100-item page).
 * v4: `price` is per token (the NAV is multiplied by the token's multiplier).
 * v5: `nav_price` is already per token, so v4 counted the multiplier twice
 *     (SNDKc read 8x). Also a server `priceIsStale` for NAVs past the bound.
 * v6: `liquidityUsd` and `tradable`.
 * v7: full-catalog DexScreener liquidity scan with `$100` tradable floor.
 */
const TOKENIZED_STOCK_CATALOG_QUERY_VERSION = 7;

/**
 * Bumped when detail-query semantics change (e.g. thin-series refetch).
 *
 * v3: tokens without a Chainlink feed chart the underlying share.
 */
const TOKENIZED_STOCK_QUERY_VERSION = 3;

export const tokenizedStockCatalogQueryKey = () => [
  "tokenized-stock-catalog",
  TOKENIZED_STOCK_CATALOG_QUERY_VERSION
];
export const tokenizedStockPickerCatalogQueryKey = () => [
  "tokenized-stock-picker-catalog",
  TOKENIZED_STOCK_CATALOG_QUERY_VERSION
];
/**
 * Keyed on the symbols asked about, so two posts with different cashtags do not
 * share a cache entry and a post with none never fetches. Symbols are already
 * sorted and uppercased by the URL builder, so the key is order-independent.
 */
export const tokenizedStockSymbolsQueryKey = (fingerprint: string) => [
  "tokenized-stock-symbols",
  TOKENIZED_STOCK_CATALOG_QUERY_VERSION,
  fingerprint
];
export const tokenizedStockQueryKey = (symbol: string, range: StockRange) => [
  "tokenized-stock",
  TOKENIZED_STOCK_QUERY_VERSION,
  symbol,
  range
];
