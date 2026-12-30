/**
 * Deterministic Barchart-style market signal detector & copy formatter for
 * Hey's tradable Base tokenized stocks (~46 liquid stocks) plus Macro
 * (S&P 500, Gold, Bitcoin).
 *
 * Pure module (zero Deno-only globals) so Vitest covers every threshold,
 * ranking, cooldown, daily cap, and post copy edge case.
 */

export type MarketAssetKind = "macro" | "stock";

export type MarketSignalType =
  | "52w_high"
  | "52w_low"
  | "big_mover"
  | "volume_spike"
  | "daily_close_scorecard"
  | "market_open"
  | "market_close"
  | "weekly_recap"
  | "fear_greed";

export type MarketSignalMode =
  | "intraday"
  | "close_scorecard"
  | "market_open"
  | "market_close"
  | "weekly_recap"
  | "fear_greed";

export type MarketTargetGroup = "bitcoin" | "finance" | "primary" | "stocks";

export interface MarketAssetConfig {
  cashtag: string;
  /** Group feed on Hey where this asset's signal publishes. */
  group: MarketTargetGroup;
  kind: MarketAssetKind;
  /** Base pool liquidity in USD (null for macro assets). */
  liquidityUsd: number | null;
  name: string;
  /** Hey `/stock/:symbol` slug for tokenized stocks (null for macro). */
  stockSlug: string | null;
  yahooSymbol: string;
}

export interface MarketSeriesPoint {
  close: number;
  time: number;
  volume: number;
}

export interface MarketQuoteSnapshot {
  asset: MarketAssetConfig;
  avgVolume20d: number | null;
  changePercent: number;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  marketTime: number;
  previousClose: number;
  price: number;
  /** Daily closes (oldest first) for 30D/1Y chart rendering. */
  series: MarketSeriesPoint[];
  volume: number | null;
}

export interface MarketSignalLogEntry {
  posted_at: string;
  signal_type: string;
  symbol: string;
}

export type SingleMarketSignalType =
  | "52w_high"
  | "52w_low"
  | "big_mover"
  | "volume_spike";

export interface DetectedSingleSignal {
  group: MarketTargetGroup;
  headline: string;
  kicker: string;
  postContent: string;
  postTitle: string;
  score: number;
  signalType: SingleMarketSignalType;
  snapshot: MarketQuoteSnapshot;
  symbol: string;
  volumeRatio: number | null;
}

export interface CloseScorecardSignal {
  gainers: MarketQuoteSnapshot[];
  group: "stocks";
  headline: string;
  kicker: string;
  losers: MarketQuoteSnapshot[];
  macro: MarketQuoteSnapshot[];
  postContent: string;
  postTitle: string;
  signalType: "daily_close_scorecard";
  symbol: string;
  trackedStockCount: number;
}

export interface MarketBellSignal {
  dateEt: string;
  group: "stocks";
  headline: string;
  indices: MarketQuoteSnapshot[];
  isFriday: boolean;
  kicker: string;
  postContent: string;
  postTitle: string;
  session: "open" | "close";
  signalType: "market_open" | "market_close";
  symbol: string;
}

export interface WeeklyRecapRow {
  asset: MarketAssetConfig;
  price: number;
  weeklyChangePercent: number;
}

export interface WeeklyRecapSignal {
  dateStamp: string;
  group: "primary";
  headline: string;
  kicker: string;
  postContent: string;
  postTitle: string;
  rows: WeeklyRecapRow[];
  signalType: "weekly_recap";
  symbol: string;
}

export interface FearGreedPoint {
  classification: string;
  timestamp: number;
  value: number;
}

export interface FearGreedSignal {
  btcSnapshot: MarketQuoteSnapshot | null;
  classification: string;
  dateStamp: string;
  ethSnapshot: MarketQuoteSnapshot | null;
  group: "primary";
  headline: string;
  history: FearGreedPoint[];
  kicker: string;
  postContent: string;
  postTitle: string;
  signalType: "fear_greed";
  symbol: string;
  value: number;
}

export type MarketSignalCandidate =
  | DetectedSingleSignal
  | CloseScorecardSignal
  | MarketBellSignal
  | WeeklyRecapSignal
  | FearGreedSignal;

export const MARKET_SIGNAL_DAILY_TOTAL_CAP = 3;
export const MARKET_SIGNAL_DAILY_INTRADAY_CAP = 2;
export const MARKET_SIGNAL_DAILY_SCORECARD_CAP = 1;
export const MARKET_SIGNAL_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
export const MARKET_SIGNAL_MIN_SPACING_MS = 2 * 60 * 60 * 1000;
export const MARKET_SIGNAL_MIN_LIQUIDITY_USD = 100;

export const WEEKLY_RECAP_ASSETS: readonly MarketAssetConfig[] = [
  {
    cashtag: "$BTC",
    group: "primary",
    kind: "macro",
    liquidityUsd: null,
    name: "Bitcoin",
    stockSlug: null,
    yahooSymbol: "BTC-USD"
  },
  {
    cashtag: "$ETH",
    group: "primary",
    kind: "macro",
    liquidityUsd: null,
    name: "Ethereum",
    stockSlug: null,
    yahooSymbol: "ETH-USD"
  },
  {
    cashtag: "$SOL",
    group: "primary",
    kind: "macro",
    liquidityUsd: null,
    name: "Solana",
    stockSlug: null,
    yahooSymbol: "SOL-USD"
  },
  {
    cashtag: "$GOLD",
    group: "primary",
    kind: "macro",
    liquidityUsd: null,
    name: "Gold",
    stockSlug: null,
    yahooSymbol: "GC=F"
  },
  {
    cashtag: "$SPX",
    group: "primary",
    kind: "macro",
    liquidityUsd: null,
    name: "S&P 500",
    stockSlug: null,
    yahooSymbol: "^GSPC"
  }
];

export const FEAR_GREED_EXTREME_FEAR_MAX = 20;
export const FEAR_GREED_EXTREME_GREED_MIN = 80;

export const US_BELL_INDEX_ASSETS: readonly MarketAssetConfig[] = [
  {
    cashtag: "$DJI",
    group: "stocks",
    kind: "macro",
    liquidityUsd: null,
    name: "Dow Jones",
    stockSlug: null,
    yahooSymbol: "^DJI"
  },
  {
    cashtag: "$SPX",
    group: "stocks",
    kind: "macro",
    liquidityUsd: null,
    name: "S&P 500",
    stockSlug: null,
    yahooSymbol: "^GSPC"
  },
  {
    cashtag: "$IXIC",
    group: "stocks",
    kind: "macro",
    liquidityUsd: null,
    name: "Nasdaq",
    stockSlug: null,
    yahooSymbol: "^IXIC"
  }
];

export const MACRO_MARKET_ASSETS: readonly MarketAssetConfig[] = [
  {
    cashtag: "$SPX",
    group: "finance",
    kind: "macro",
    liquidityUsd: null,
    name: "S&P 500",
    stockSlug: null,
    yahooSymbol: "^GSPC"
  },
  {
    cashtag: "$GOLD",
    group: "finance",
    kind: "macro",
    liquidityUsd: null,
    name: "Gold",
    stockSlug: null,
    yahooSymbol: "GC=F"
  },
  {
    cashtag: "$BTC",
    group: "bitcoin",
    kind: "macro",
    liquidityUsd: null,
    name: "Bitcoin",
    stockSlug: null,
    yahooSymbol: "BTC-USD"
  }
];

interface AssetThresholds {
  bigMoverPct: number;
  breakoutMinChangePct: number;
  breakoutTolerancePct: number;
  volumeSpikeMinChangePct: number;
  volumeSpikeRatio: number;
}

const THRESHOLDS_BY_SYMBOL: Record<string, AssetThresholds> = {
  "^GSPC": {
    bigMoverPct: 2.0,
    breakoutMinChangePct: 0.75,
    breakoutTolerancePct: 0.15,
    volumeSpikeMinChangePct: 1.0,
    volumeSpikeRatio: 2.2
  },
  "BTC-USD": {
    bigMoverPct: 5.0,
    breakoutMinChangePct: 2.0,
    breakoutTolerancePct: 0.25,
    volumeSpikeMinChangePct: 2.5,
    volumeSpikeRatio: 2.5
  },
  "GC=F": {
    bigMoverPct: 2.5,
    breakoutMinChangePct: 1.0,
    breakoutTolerancePct: 0.2,
    volumeSpikeMinChangePct: 1.5,
    volumeSpikeRatio: 2.5
  }
};

const DEFAULT_STOCK_THRESHOLDS: AssetThresholds = {
  bigMoverPct: 5.0,
  breakoutMinChangePct: 1.5,
  breakoutTolerancePct: 0.2,
  volumeSpikeMinChangePct: 2.5,
  volumeSpikeRatio: 2.5
};

export const getThresholdsForAsset = (
  asset: MarketAssetConfig
): AssetThresholds =>
  THRESHOLDS_BY_SYMBOL[asset.yahooSymbol] ?? DEFAULT_STOCK_THRESHOLDS;

export const formatUsdPrice = (value: number): string => {
  if (!Number.isFinite(value)) {
    return "$0.00";
  }

  const abs = Math.abs(value);
  const digits = abs >= 1000 ? 0 : abs >= 1 ? 2 : 4;

  return `$${value.toLocaleString("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits
  })}`;
};

const INDEX_YAHOO_SYMBOLS = new Set(["^DJI", "^GSPC", "^IXIC"]);

export const formatIndexLevel = (
  value: number,
  asset: MarketAssetConfig
): string => {
  if (INDEX_YAHOO_SYMBOLS.has(asset.yahooSymbol)) {
    return value.toLocaleString("en-US", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    });
  }

  return formatUsdPrice(value);
};

export const formatSignedPoints = (value: number): string => {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe > 0 ? "+" : "";

  return `${sign}${safe.toLocaleString("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2
  })}`;
};

export const formatSignedPercent = (value: number): string => {
  const rounded = Number.isFinite(value) ? value : 0;
  const sign = rounded > 0 ? "+" : "";

  return `${sign}${rounded.toFixed(2)}%`;
};

export const formatCompactUsd = (value: number): string => {
  if (!Number.isFinite(value) || value <= 0) {
    return "$0";
  }
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(0)}K`;
  }
  return `$${Math.round(value)}`;
};

/**
 * Converts a Coinbase/Hey tokenized stock ticker (`BRK.B`, `NVDA`) into
 * Yahoo Finance's symbol (`BRK-B`, `NVDA`).
 */
export const yahooSymbolForStockTicker = (ticker: string): string | null => {
  const cleaned = ticker.trim().toUpperCase();
  if (!/^[A-Z0-9.-]{1,12}$/.test(cleaned)) {
    return null;
  }
  return cleaned.replace(/\./g, "-");
};

/**
 * Parses a Yahoo Finance `/v8/finance/chart/{symbol}?range=1y&interval=1d`
 * payload into a normalized `MarketQuoteSnapshot`.
 */
export const parseYahooChartSnapshot = (
  asset: MarketAssetConfig,
  payload: unknown
): MarketQuoteSnapshot | null => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const chart = (payload as { chart?: { result?: unknown[] } }).chart;
  const result = Array.isArray(chart?.result)
    ? (chart.result[0] as Record<string, unknown> | undefined)
    : undefined;

  if (!result || typeof result !== "object") {
    return null;
  }

  const meta = result.meta as Record<string, unknown> | undefined;
  if (!meta || typeof meta !== "object") {
    return null;
  }

  const price = Number(meta.regularMarketPrice);
  const previousClose = Number(
    meta.chartPreviousClose ?? meta.previousClose ?? meta.regularMarketPrice
  );

  if (
    !(
      Number.isFinite(price) &&
      price > 0 &&
      Number.isFinite(previousClose) &&
      previousClose > 0
    )
  ) {
    return null;
  }

  const timestamps = Array.isArray(result.timestamp)
    ? (result.timestamp as unknown[])
    : [];
  const indicators = result.indicators as
    | { quote?: Array<{ close?: unknown[]; volume?: unknown[] }> }
    | undefined;
  const quoteObj = Array.isArray(indicators?.quote)
    ? indicators.quote[0]
    : undefined;
  const closes = Array.isArray(quoteObj?.close) ? quoteObj.close : [];
  const volumes = Array.isArray(quoteObj?.volume) ? quoteObj.volume : [];

  const series: MarketSeriesPoint[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const t = Number(timestamps[i]);
    const c = Number(closes[i]);
    const v = Number(volumes[i] ?? 0);
    if (Number.isFinite(t) && Number.isFinite(c) && c > 0) {
      series.push({
        close: c,
        time: t,
        volume: Number.isFinite(v) && v >= 0 ? v : 0
      });
    }
  }

  // Prefer the previous daily close from the 1y series when available, because
  // Yahoo's `chartPreviousClose` on `range=1y` is the close from 1 year ago!
  const marketTime =
    Number(meta.regularMarketTime) || Math.floor(Date.now() / 1000);
  const marketDay = new Date(marketTime * 1000).toISOString().slice(0, 10);

  let sessionPrevClose: number | null = null;
  for (let i = series.length - 1; i >= 0; i--) {
    const day = new Date(series[i].time * 1000).toISOString().slice(0, 10);
    if (day !== marketDay) {
      sessionPrevClose = series[i].close;
      break;
    }
  }

  const metaPrev = Number(
    meta.regularMarketPreviousClose ?? meta.previousClose
  );
  const effectivePrevClose =
    Number.isFinite(metaPrev) && metaPrev > 0
      ? metaPrev
      : (sessionPrevClose ?? previousClose);

  const changePercent =
    ((price - effectivePrevClose) / effectivePrevClose) * 100;

  // Compute 52-week high/low from meta or series fallback
  const metaHigh = Number(meta.fiftyTwoWeekHigh);
  const metaLow = Number(meta.fiftyTwoWeekLow);
  const seriesCloses = series.map((p) => p.close);
  const fiftyTwoWeekHigh =
    Number.isFinite(metaHigh) && metaHigh > 0
      ? Math.max(metaHigh, price)
      : seriesCloses.length > 0
        ? Math.max(...seriesCloses, price)
        : null;
  const fiftyTwoWeekLow =
    Number.isFinite(metaLow) && metaLow > 0
      ? Math.min(metaLow, price)
      : seriesCloses.length > 0
        ? Math.min(...seriesCloses, price)
        : null;

  // Compute 20-session trailing average volume (excluding current session)
  const priorVolumes = series
    .filter(
      (p) => new Date(p.time * 1000).toISOString().slice(0, 10) !== marketDay
    )
    .map((p) => p.volume)
    .filter((v) => v > 0);
  const last20 = priorVolumes.slice(-20);
  const avgVolume20d =
    last20.length >= 10
      ? last20.reduce((sum, v) => sum + v, 0) / last20.length
      : null;

  const rawVol = Number(meta.regularMarketVolume);
  const volume = Number.isFinite(rawVol) && rawVol > 0 ? rawVol : null;

  // Ensure the final series point reflects the live regularMarketPrice
  const finalSeries = [...series];
  if (
    finalSeries.length === 0 ||
    new Date(finalSeries[finalSeries.length - 1].time * 1000)
      .toISOString()
      .slice(0, 10) !== marketDay
  ) {
    finalSeries.push({ close: price, time: marketTime, volume: volume ?? 0 });
  } else {
    finalSeries[finalSeries.length - 1] = {
      close: price,
      time: marketTime,
      volume: volume ?? finalSeries[finalSeries.length - 1].volume
    };
  }

  return {
    asset,
    avgVolume20d,
    changePercent,
    fiftyTwoWeekHigh,
    fiftyTwoWeekLow,
    marketTime,
    previousClose: effectivePrevClose,
    price,
    series: finalSeries,
    volume
  };
};

const buildSinglePostCopy = (
  signalType: SingleMarketSignalType,
  snapshot: MarketQuoteSnapshot,
  volumeRatio: number | null
): {
  headline: string;
  kicker: string;
  postContent: string;
  postTitle: string;
} => {
  const { asset, changePercent, fiftyTwoWeekHigh, fiftyTwoWeekLow, price } =
    snapshot;
  const priceText = formatIndexLevel(price, asset);
  const pctText = formatSignedPercent(changePercent);
  const rangeLine =
    fiftyTwoWeekLow !== null && fiftyTwoWeekHigh !== null
      ? `52W Range: ${formatIndexLevel(fiftyTwoWeekLow, asset)} – ${formatIndexLevel(fiftyTwoWeekHigh, asset)}`
      : null;
  const ctaLine =
    asset.kind === "stock" && asset.stockSlug
      ? `Trade on Base via Hey: https://hey.xyz/stock/${asset.stockSlug}`
      : null;
  const footerLines = [
    ...(rangeLine ? [rangeLine] : []),
    ...(ctaLine ? [ctaLine] : [])
  ];

  if (signalType === "52w_high") {
    const headline = `${asset.name} (${asset.cashtag}) hits a new 52-week high at ${priceText} (${pctText})`;
    const lines = [
      `🚨 ${asset.cashtag} just hit a new 52-week high of ${priceText} (${pctText} today).`,
      ...(footerLines.length > 0 ? ["", ...footerLines] : [])
    ];
    return {
      headline,
      kicker: "52-WEEK HIGH",
      postContent: lines.join("\n"),
      postTitle: headline
    };
  }

  if (signalType === "52w_low") {
    const headline = `${asset.name} (${asset.cashtag}) drops to a new 52-week low at ${priceText} (${pctText})`;
    const lines = [
      `📉 ${asset.cashtag} just hit a new 52-week low of ${priceText} (${pctText} today).`,
      ...(footerLines.length > 0 ? ["", ...footerLines] : [])
    ];
    return {
      headline,
      kicker: "52-WEEK LOW",
      postContent: lines.join("\n"),
      postTitle: headline
    };
  }

  if (signalType === "volume_spike") {
    const ratioText =
      volumeRatio !== null ? `${volumeRatio.toFixed(1)}x` : "2.5x+";
    const headline = `Unusual volume in ${asset.name} (${asset.cashtag}): ${ratioText} its 20-day average`;
    const lines = [
      `📊 Unusual volume in ${asset.cashtag}: trading at ${ratioText} its 20-day average volume (${priceText}, ${pctText} today).`,
      ...(footerLines.length > 0 ? ["", ...footerLines] : [])
    ];
    return {
      headline,
      kicker: "UNUSUAL VOLUME",
      postContent: lines.join("\n"),
      postTitle: headline
    };
  }

  // big_mover
  const verb = changePercent >= 0 ? "surges" : "slides";
  const emoji = changePercent >= 0 ? "📈" : "🔻";
  const scopeLabel =
    asset.kind === "stock" ? "among tradable Base stocks" : "today";
  const headline = `${asset.name} (${asset.cashtag}) ${verb} ${pctText} to ${priceText}`;
  const lines = [
    `${emoji} ${asset.cashtag} ${verb} ${pctText} to ${priceText} ${scopeLabel}.`,
    ...(footerLines.length > 0 ? ["", ...footerLines] : [])
  ];
  return {
    headline,
    kicker: changePercent >= 0 ? "TOP MOVER · UP" : "TOP MOVER · DOWN",
    postContent: lines.join("\n"),
    postTitle: headline
  };
};

/**
 * Evaluates all quotes and returns eligible intraday signal candidates sorted
 * by signal strength (highest conviction first), respecting the 7-day
 * per-(symbol, signal_type) cooldown.
 */
export const detectIntradaySignals = (
  snapshots: readonly MarketQuoteSnapshot[],
  recentLogs: readonly MarketSignalLogEntry[],
  nowMs: number
): DetectedSingleSignal[] => {
  const isOnCooldown = (symbol: string, signalType: string): boolean => {
    const cutoff = nowMs - MARKET_SIGNAL_COOLDOWN_MS;
    return recentLogs.some(
      (entry) =>
        entry.symbol.toLowerCase() === symbol.toLowerCase() &&
        entry.signal_type === signalType &&
        Date.parse(entry.posted_at) >= cutoff
    );
  };

  // Also avoid posting two different signals for the exact same symbol within 24h
  const postedSymbolLast24h = (symbol: string): boolean => {
    const cutoff = nowMs - 24 * 60 * 60 * 1000;
    return recentLogs.some(
      (entry) =>
        entry.symbol.toLowerCase() === symbol.toLowerCase() &&
        Date.parse(entry.posted_at) >= cutoff
    );
  };

  const candidates: DetectedSingleSignal[] = [];

  for (const snapshot of snapshots) {
    const {
      asset,
      avgVolume20d,
      changePercent,
      fiftyTwoWeekHigh,
      fiftyTwoWeekLow,
      price,
      volume
    } = snapshot;

    if (postedSymbolLast24h(asset.cashtag)) {
      continue;
    }

    const thresholds = getThresholdsForAsset(asset);
    const absChange = Math.abs(changePercent);
    const volumeRatio =
      volume !== null && avgVolume20d !== null && avgVolume20d > 0
        ? volume / avgVolume20d
        : null;

    // Priority 1: 52-week high breakout
    if (
      fiftyTwoWeekHigh !== null &&
      fiftyTwoWeekHigh > 0 &&
      changePercent >= thresholds.breakoutMinChangePct &&
      price >= fiftyTwoWeekHigh * (1 - thresholds.breakoutTolerancePct / 100) &&
      !isOnCooldown(asset.cashtag, "52w_high")
    ) {
      const copy = buildSinglePostCopy("52w_high", snapshot, volumeRatio);
      candidates.push({
        ...copy,
        group: asset.group,
        score: 100 + absChange * 3 + (asset.kind === "macro" ? 15 : 0),
        signalType: "52w_high",
        snapshot,
        symbol: asset.cashtag,
        volumeRatio
      });
      continue;
    }

    // Priority 2: 52-week low breakdown
    if (
      fiftyTwoWeekLow !== null &&
      fiftyTwoWeekLow > 0 &&
      changePercent <= -thresholds.breakoutMinChangePct &&
      price <= fiftyTwoWeekLow * (1 + thresholds.breakoutTolerancePct / 100) &&
      !isOnCooldown(asset.cashtag, "52w_low")
    ) {
      const copy = buildSinglePostCopy("52w_low", snapshot, volumeRatio);
      candidates.push({
        ...copy,
        group: asset.group,
        score: 95 + absChange * 3 + (asset.kind === "macro" ? 15 : 0),
        signalType: "52w_low",
        snapshot,
        symbol: asset.cashtag,
        volumeRatio
      });
      continue;
    }

    // Priority 3: Big daily mover
    if (
      absChange >= thresholds.bigMoverPct &&
      !isOnCooldown(asset.cashtag, "big_mover")
    ) {
      const copy = buildSinglePostCopy("big_mover", snapshot, volumeRatio);
      candidates.push({
        ...copy,
        group: asset.group,
        score: 70 + absChange * 4 + (asset.kind === "macro" ? 20 : 0),
        signalType: "big_mover",
        snapshot,
        symbol: asset.cashtag,
        volumeRatio
      });
      continue;
    }

    // Priority 4: Unusual volume spike
    if (
      volumeRatio !== null &&
      volumeRatio >= thresholds.volumeSpikeRatio &&
      absChange >= thresholds.volumeSpikeMinChangePct &&
      !isOnCooldown(asset.cashtag, "volume_spike")
    ) {
      const copy = buildSinglePostCopy("volume_spike", snapshot, volumeRatio);
      candidates.push({
        ...copy,
        group: asset.group,
        score: 60 + volumeRatio * 6 + absChange * 2,
        signalType: "volume_spike",
        snapshot,
        symbol: asset.cashtag,
        volumeRatio
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
};

/**
 * Builds the once-daily US Market Close scorecard across all tradable Base
 * tokenized stocks plus the S&P 500 / Gold / BTC macro footer.
 */
export const buildCloseScorecard = (
  stockSnapshots: readonly MarketQuoteSnapshot[],
  macroSnapshots: readonly MarketQuoteSnapshot[],
  dateIso: string
): CloseScorecardSignal | null => {
  if (stockSnapshots.length < 4) {
    return null;
  }

  const sorted = [...stockSnapshots].sort(
    (a, b) => b.changePercent - a.changePercent
  );
  const gainers = sorted.filter((s) => s.changePercent > 0).slice(0, 5);
  const losers = [...sorted]
    .reverse()
    .filter((s) => s.changePercent < 0)
    .slice(0, 5);

  if (gainers.length === 0 && losers.length === 0) {
    return null;
  }

  const formatRow = (items: readonly MarketQuoteSnapshot[]) =>
    items
      .map((s) => `${s.asset.cashtag} ${formatSignedPercent(s.changePercent)}`)
      .join(" · ");

  const macroLine =
    macroSnapshots.length > 0
      ? `Macro: ${macroSnapshots
          .map((m) => `${m.asset.name} ${formatSignedPercent(m.changePercent)}`)
          .join(" · ")}`
      : null;

  const lines = ["🇺🇸 US Market Close — Top Base Tokenized Stock Movers", ""];
  if (gainers.length > 0) {
    lines.push(`🟢 ${formatRow(gainers)}`);
  }
  if (losers.length > 0) {
    lines.push(`🔴 ${formatRow(losers)}`);
  }
  lines.push("");
  if (macroLine) {
    lines.push(macroLine);
  }
  lines.push("Trade tokenized stocks on Base: https://hey.xyz/stock");

  const dayTag = dateIso.slice(0, 10);
  const headline = `US Market Close · Top Base Tokenized Stock Movers (${dayTag})`;

  return {
    gainers,
    group: "stocks",
    headline,
    kicker: `US MARKET CLOSE · ${dayTag}`,
    losers,
    macro: [...macroSnapshots],
    postContent: lines.join("\n"),
    postTitle: headline,
    signalType: "daily_close_scorecard",
    symbol: `CLOSE_${dayTag}`,
    trackedStockCount: stockSnapshots.length
  };
};

export interface UsEasternParts {
  dateEt: string;
  hour: number;
  minute: number;
  weekday: string;
}

const US_EASTERN_FORMATTER = new Intl.DateTimeFormat("en-US", {
  day: "2-digit",
  hour: "2-digit",
  hour12: false,
  minute: "2-digit",
  month: "2-digit",
  timeZone: "America/New_York",
  weekday: "short",
  year: "numeric"
});

export const getUsEasternParts = (date: Date): UsEasternParts => {
  const parts = US_EASTERN_FORMATTER.formatToParts(date);
  const byType = new Map(parts.map((part) => [part.type, part.value]));
  const year = byType.get("year") ?? "1970";
  const month = byType.get("month") ?? "01";
  const day = byType.get("day") ?? "01";
  const rawHour = Number(byType.get("hour") ?? "0");
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(byType.get("minute") ?? "0");
  const weekday = byType.get("weekday") ?? "Mon";

  return {
    dateEt: `${year}-${month}-${day}`,
    hour,
    minute,
    weekday
  };
};

const US_MARKET_WEEKDAYS = new Set(["Mon", "Tue", "Wed", "Thu", "Fri"]);

/**
 * Guards DST-safe dual-UTC cron triggers (`13,14` for 9:30 AM ET open and
 * `20,21` for 4:00 PM ET close) so only the slot matching the actual Eastern
 * Time bell fires.
 */
export const isWithinUsBellWindow = (
  mode: "market_open" | "market_close",
  now: Date
): boolean => {
  const et = getUsEasternParts(now);

  if (!US_MARKET_WEEKDAYS.has(et.weekday)) {
    return false;
  }

  const minutes = et.hour * 60 + et.minute;

  if (mode === "market_open") {
    // 9:30 AM – 10:15 AM ET
    return minutes >= 9 * 60 + 30 && minutes < 10 * 60 + 15;
  }

  // 4:00 PM – 4:45 PM ET
  return minutes >= 16 * 60 && minutes < 16 * 60 + 45;
};

/**
 * Confirms at least one index quote updated on today's Eastern Time calendar
 * date so U.S. market holidays (Christmas, Thanksgiving, July 4th, etc.) are
 * skipped automatically without a hardcoded holiday table.
 */
export const hasFreshUsSessionQuote = (
  indexSnapshots: readonly MarketQuoteSnapshot[],
  now: Date
): boolean => {
  const todayEt = getUsEasternParts(now).dateEt;

  return indexSnapshots.some((snap) => {
    if (!(Number.isFinite(snap.marketTime) && snap.marketTime > 0)) {
      return false;
    }

    return (
      getUsEasternParts(new Date(snap.marketTime * 1000)).dateEt === todayEt
    );
  });
};

/**
 * Builds the daily U.S. Stock Market Opening Bell (9:30 AM ET) or Closing Bell
 * (4:00 PM ET) update for Dow Jones, S&P 500, and Nasdaq with 23/5 trading
 * session context.
 */
export const buildMarketBellSignal = (
  session: "open" | "close",
  indexSnapshots: readonly MarketQuoteSnapshot[],
  now: Date
): MarketBellSignal | null => {
  const order = ["^DJI", "^GSPC", "^IXIC"];
  const ordered = order
    .map((symbol) =>
      indexSnapshots.find((snap) => snap.asset.yahooSymbol === symbol)
    )
    .filter((snap): snap is MarketQuoteSnapshot => Boolean(snap));

  if (ordered.length < 3) {
    return null;
  }

  const et = getUsEasternParts(now);
  const isFriday = et.weekday === "Fri";
  const isOpen = session === "open";
  const indexLines = ordered.map(
    (snap) =>
      `${snap.asset.name}: ${formatIndexLevel(snap.price, snap.asset)} (${formatSignedPercent(snap.changePercent)})`
  );

  const sessionNote = isOpen
    ? "Core session runs 9:30 AM–4:00 PM ET · 23/5 extended trading continues until 8:00 PM ET."
    : isFriday
      ? "23/5 trading stays live in after-hours until the 8:00 PM ET weekly close; overnight resumes Sunday 9:00 PM ET."
      : "23/5 trading stays live: after-hours until 8:00 PM ET, 1-hour pause (8–9 PM ET), then overnight resumes at 9:00 PM ET.";

  const titleLine = isOpen
    ? "🔔 U.S. Stock Markets Opened"
    : "🔔 U.S. Stock Markets Closed";

  const lines = [
    titleLine,
    "",
    ...indexLines,
    "",
    sessionNote,
    "Trade tokenized U.S. stocks 24/7 on Base: https://hey.xyz/stock"
  ];

  const headline = isOpen
    ? `U.S. Stock Markets Opened (${et.dateEt})`
    : `U.S. Stock Markets Closed (${et.dateEt})`;

  return {
    dateEt: et.dateEt,
    group: "stocks",
    headline,
    indices: ordered,
    isFriday,
    kicker: isOpen ? "OPENING BELL · 9:30 AM ET" : "CLOSING BELL · 4:00 PM ET",
    postContent: lines.join("\n"),
    postTitle: headline,
    session,
    signalType: isOpen ? "market_open" : "market_close",
    symbol: isOpen ? `US_OPEN_${et.dateEt}` : `US_CLOSE_${et.dateEt}`
  };
};

/**
 * Computes 7-day percentage change from a quote's daily series (comparing
 * current price against the close nearest to 7 days earlier).
 */
export const computeWeeklyChangePercent = (
  snapshot: MarketQuoteSnapshot
): number => {
  const targetSec = snapshot.marketTime - 7 * 24 * 60 * 60;
  let baseline = snapshot.previousClose;

  for (let i = snapshot.series.length - 1; i >= 0; i -= 1) {
    const pt = snapshot.series[i];
    if (pt && pt.time <= targetSec && pt.close > 0) {
      baseline = pt.close;
      break;
    }
  }

  if (baseline <= 0) {
    return snapshot.changePercent;
  }

  return ((snapshot.price - baseline) / baseline) * 100;
};

/**
 * Builds the Sunday Weekly Crypto & Macro Recap across BTC, ETH, SOL, Gold,
 * and S&P 500.
 */
export const buildWeeklyRecapSignal = (
  snapshots: readonly MarketQuoteSnapshot[],
  now: Date
): WeeklyRecapSignal | null => {
  const order = ["BTC-USD", "ETH-USD", "SOL-USD", "GC=F", "^GSPC"];
  const rows: WeeklyRecapRow[] = [];

  for (const symbol of order) {
    const snap = snapshots.find((s) => s.asset.yahooSymbol === symbol);
    if (!snap) continue;
    rows.push({
      asset: snap.asset,
      price: snap.price,
      weeklyChangePercent: computeWeeklyChangePercent(snap)
    });
  }

  if (rows.length < 3) {
    return null;
  }

  const dateStamp = now.toISOString().slice(0, 10);
  const rowLines = rows.map(
    (row) =>
      `${row.asset.name} (${row.asset.cashtag}): ${formatIndexLevel(row.price, row.asset)} (${formatSignedPercent(row.weeklyChangePercent)} 7D)`
  );

  const lines = ["📊 Weekly Crypto & Macro Recap", "", ...rowLines];
  const headline = `Weekly Crypto & Macro Recap (${dateStamp})`;

  return {
    dateStamp,
    group: "primary",
    headline,
    kicker: `WEEKLY RECAP · ${dateStamp}`,
    postContent: lines.join("\n"),
    postTitle: headline,
    rows,
    signalType: "weekly_recap",
    symbol: `WEEKLY_${dateStamp}`
  };
};

/**
 * Builds an extreme Crypto Fear & Greed Index alert only when sentiment hits
 * Extreme Fear (<= 20) or Extreme Greed (>= 80), respecting a 7-day cooldown.
 */
export const buildFearGreedSignal = (
  history: readonly FearGreedPoint[],
  btcSnapshot: MarketQuoteSnapshot | null,
  ethSnapshot: MarketQuoteSnapshot | null,
  recentLogs: readonly MarketSignalLogEntry[],
  nowMs: number,
  ignoreThresholds = false
): FearGreedSignal | null => {
  const latest = history[0];
  if (!latest || !Number.isFinite(latest.value)) {
    return null;
  }

  const isExtremeFear = latest.value <= FEAR_GREED_EXTREME_FEAR_MAX;
  const isExtremeGreed = latest.value >= FEAR_GREED_EXTREME_GREED_MIN;

  if (!(ignoreThresholds || isExtremeFear || isExtremeGreed)) {
    return null;
  }

  if (!ignoreThresholds) {
    const cutoff = nowMs - MARKET_SIGNAL_COOLDOWN_MS;
    const postedRecently = recentLogs.some(
      (entry) =>
        entry.signal_type === "fear_greed" &&
        Date.parse(entry.posted_at) >= cutoff
    );
    if (postedRecently) {
      return null;
    }
  }

  const dateStamp = new Date(nowMs).toISOString().slice(0, 10);
  const emoji = latest.value <= 25 ? "🥶" : latest.value >= 75 ? "🔥" : "🧭";
  const label =
    latest.classification || (isExtremeFear ? "Extreme Fear" : "Extreme Greed");
  const contextParts: string[] = [];
  if (btcSnapshot) {
    contextParts.push(
      `$BTC ${formatIndexLevel(btcSnapshot.price, btcSnapshot.asset)} (${formatSignedPercent(btcSnapshot.changePercent)})`
    );
  }
  if (ethSnapshot) {
    contextParts.push(
      `$ETH ${formatIndexLevel(ethSnapshot.price, ethSnapshot.asset)} (${formatSignedPercent(ethSnapshot.changePercent)})`
    );
  }

  const lines = [
    `${emoji} Crypto Fear & Greed Index hits ${latest.value}/100 — ${label}`,
    "",
    ...(contextParts.length > 0 ? [contextParts.join(" · "), ""] : []),
    "Historical extremes often mark emotional inflection points across crypto markets."
  ];
  const headline = `Crypto Fear & Greed Index: ${latest.value}/100 (${label})`;

  return {
    btcSnapshot,
    classification: label,
    dateStamp,
    ethSnapshot,
    group: "primary",
    headline,
    history: [...history].slice(0, 7).reverse(),
    kicker: `SENTIMENT ALERT · ${label.toUpperCase()}`,
    postContent: lines.join("\n"),
    postTitle: headline,
    signalType: "fear_greed",
    symbol: `FNG_${dateStamp}`,
    value: latest.value
  };
};

export interface DailyBudgetStatus {
  allowed: boolean;
  intradayPostedToday: number;
  reason?: string;
  scorecardsPostedToday: number;
  totalPostedToday: number;
}

const INDEPENDENT_SIGNAL_TYPES = new Set([
  "market_open",
  "market_close",
  "weekly_recap",
  "fear_greed"
]);

/**
 * Enforces the daily cadence:
 *  - Bell posts (`market_open`, `market_close`): max 1 each per UTC day,
 *    tracked independently so they never starve or get blocked by intraday alerts.
 *  - Intraday + close scorecard:
 *    - Max 3 total non-bell posts per UTC day
 *    - Max 1 daily close scorecard per UTC day
 *    - Max 2 intraday signals per UTC day (with >= 2h spacing)
 */
export const evaluateDailyBudget = (
  mode: MarketSignalMode,
  todayLogs: readonly MarketSignalLogEntry[],
  nowMs: number
): DailyBudgetStatus => {
  const nonBellLogs = todayLogs.filter(
    (row) => !INDEPENDENT_SIGNAL_TYPES.has(row.signal_type)
  );
  const totalPostedToday = nonBellLogs.length;
  const scorecardsPostedToday = nonBellLogs.filter(
    (row) => row.signal_type === "daily_close_scorecard"
  ).length;
  const intradayPostedToday = totalPostedToday - scorecardsPostedToday;

  if (INDEPENDENT_SIGNAL_TYPES.has(mode)) {
    const alreadyPosted = todayLogs.some((row) => row.signal_type === mode);

    if (alreadyPosted) {
      return {
        allowed: false,
        intradayPostedToday,
        reason: `${mode} update already posted today`,
        scorecardsPostedToday,
        totalPostedToday
      };
    }

    return {
      allowed: true,
      intradayPostedToday,
      scorecardsPostedToday,
      totalPostedToday
    };
  }

  if (totalPostedToday >= MARKET_SIGNAL_DAILY_TOTAL_CAP) {
    return {
      allowed: false,
      intradayPostedToday,
      reason: `Daily total cap (${MARKET_SIGNAL_DAILY_TOTAL_CAP}) reached`,
      scorecardsPostedToday,
      totalPostedToday
    };
  }

  if (
    mode === "close_scorecard" &&
    scorecardsPostedToday >= MARKET_SIGNAL_DAILY_SCORECARD_CAP
  ) {
    return {
      allowed: false,
      intradayPostedToday,
      reason: "Daily close scorecard already posted today",
      scorecardsPostedToday,
      totalPostedToday
    };
  }

  if (mode === "intraday") {
    if (intradayPostedToday >= MARKET_SIGNAL_DAILY_INTRADAY_CAP) {
      return {
        allowed: false,
        intradayPostedToday,
        reason: `Daily intraday signal cap (${MARKET_SIGNAL_DAILY_INTRADAY_CAP}) reached`,
        scorecardsPostedToday,
        totalPostedToday
      };
    }

    const latestIntradayMs = nonBellLogs
      .filter((row) => row.signal_type !== "daily_close_scorecard")
      .map((row) => Date.parse(row.posted_at))
      .filter((ts) => Number.isFinite(ts))
      .sort((a, b) => b - a)[0];

    if (
      latestIntradayMs !== undefined &&
      nowMs - latestIntradayMs < MARKET_SIGNAL_MIN_SPACING_MS
    ) {
      return {
        allowed: false,
        intradayPostedToday,
        reason: "Minimum 2-hour spacing between intraday signals not elapsed",
        scorecardsPostedToday,
        totalPostedToday
      };
    }
  }

  return {
    allowed: true,
    intradayPostedToday,
    scorecardsPostedToday,
    totalPostedToday
  };
};
