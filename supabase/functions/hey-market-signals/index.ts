import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import { type Address, getAddress, type Hex } from "npm:viem@2.21.54";
import {
  DEFAULT_LENS_RPC_URL,
  RSS_GROUP_ADDRESS_BY_GROUP,
  RSS_GROUP_LENS_FEED_BY_GROUP
} from "../_shared/heyLensConstants.ts";
import { publishHeyPost } from "../_shared/lensHeyPost.ts";
import {
  renderCloseScorecardSvg,
  renderFearGreedSvg,
  renderMarketBellSvg,
  renderSingleSignalSvg,
  renderWeeklyRecapSvg
} from "../_shared/marketSignalChartSvg.ts";
import { renderSvgToPng } from "../_shared/marketSignalPng.ts";
import {
  buildCloseScorecard,
  buildFearGreedSignal,
  buildMarketBellSignal,
  buildWeeklyRecapSignal,
  detectIntradaySignals,
  evaluateDailyBudget,
  type FearGreedPoint,
  hasFreshUsSessionQuote,
  isWithinUsBellWindow,
  MACRO_MARKET_ASSETS,
  MARKET_SIGNAL_COOLDOWN_MS,
  MARKET_SIGNAL_MIN_LIQUIDITY_USD,
  type MarketAssetConfig,
  type MarketQuoteSnapshot,
  type MarketSignalCandidate,
  type MarketSignalLogEntry,
  type MarketSignalMode,
  parseYahooChartSnapshot,
  US_BELL_INDEX_ASSETS,
  WEEKLY_RECAP_ASSETS,
  yahooSymbolForStockTicker
} from "../_shared/marketSignals.ts";

const HEY_STOCKS_CATALOG_URL = "https://hey.xyz/stocks?fast=1";
const COINBASE_STOCKS_URL =
  "https://api.coinbase.com/v1/tokenized-stocks?page_size=500";
const DEXSCREENER_BASE_URL = "https://api.dexscreener.com/tokens/v1/base/";
const YAHOO_CHART_BASE_URL =
  "https://query1.finance.yahoo.com/v8/finance/chart/";
const YAHOO_USER_AGENT =
  "Mozilla/5.0 (compatible; HeyMarketSignals/1.0; +https://hey.xyz)";
const YAHOO_CONCURRENCY = 6;
const UPSTREAM_TIMEOUT_MS = 10_000;

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    },
    status
  });

const isAuthorized = (request: Request, serviceRoleKey: string): boolean => {
  const authorization = request.headers.get("Authorization")?.trim() ?? "";
  const cronSecret = request.headers.get("x-cron-secret")?.trim() ?? "";
  const configuredCronSecret = Deno.env.get("HEY_RSS_CRON_SECRET")?.trim();

  if (authorization === `Bearer ${serviceRoleKey}`) {
    return true;
  }

  if (
    configuredCronSecret &&
    cronSecret.length > 0 &&
    cronSecret === configuredCronSecret
  ) {
    return true;
  }

  return false;
};

const resolveLensAccount = (): Address => {
  const raw = Deno.env.get("LENS_ACCOUNT")?.trim();
  if (!raw) {
    throw new Error("LENS_ACCOUNT is not configured");
  }
  return getAddress(raw);
};

const resolveSignerPrivateKey = (): Hex => {
  const raw = Deno.env.get("SIGNER_PRIVATE_KEY")?.trim();
  if (!raw) {
    throw new Error("SIGNER_PRIVATE_KEY is not configured");
  }
  return raw as Hex;
};

interface MarketSignalRequestBody {
  dryRun?: boolean;
  mode?: MarketSignalMode;
}

const fetchJson = async (
  url: string,
  headers: Record<string, string> = {}
): Promise<unknown | null> => {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json", ...headers },
      method: "GET",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
    });
    if (!response.ok) {
      return null;
    }
    return await response.json();
  } catch {
    return null;
  }
};

/**
 * Loads Hey's tradable Base tokenized stocks that are liquid enough for a
 * market signal. The catalog's `tradable` has no depth floor (any pool or a
 * Relay route), so signals keep their own `MARKET_SIGNAL_MIN_LIQUIDITY_USD`.
 * Prefers Hey's own `/stocks?fast=1` catalog and falls back to Coinbase +
 * DexScreener directly if the catalog is cold.
 */
const loadTradableBaseStocks = async (): Promise<MarketAssetConfig[]> => {
  const heyPayload = (await fetchJson(HEY_STOCKS_CATALOG_URL)) as {
    tokens?: Array<{
      liquidityUsd?: number | null;
      name?: string;
      symbol?: string;
      ticker?: string;
      tradable?: boolean;
    }>;
  } | null;

  const heyTokens = Array.isArray(heyPayload?.tokens) ? heyPayload.tokens : [];
  const heyTradable = heyTokens.filter(
    (t) =>
      t.tradable === true &&
      typeof t.symbol === "string" &&
      typeof t.ticker === "string" &&
      (typeof t.liquidityUsd !== "number" ||
        t.liquidityUsd >= MARKET_SIGNAL_MIN_LIQUIDITY_USD)
  );

  if (heyTradable.length >= 10) {
    const assets: MarketAssetConfig[] = [];
    for (const token of heyTradable) {
      const yahooSymbol = yahooSymbolForStockTicker(token.ticker ?? "");
      if (!yahooSymbol || !token.symbol) {
        continue;
      }
      assets.push({
        cashtag: token.symbol.startsWith("$")
          ? token.symbol
          : `$${token.symbol}`,
        group: "stocks",
        kind: "stock",
        liquidityUsd:
          typeof token.liquidityUsd === "number" ? token.liquidityUsd : null,
        name: (token.name || token.symbol).trim(),
        stockSlug: token.symbol.replace(/^\$/, ""),
        yahooSymbol
      });
    }
    return assets;
  }

  // Fallback: Coinbase listing + DexScreener Base pool liquidity, same floor
  const cbPayload = (await fetchJson(COINBASE_STOCKS_URL)) as {
    data?: Array<{
      contract_address?: string;
      name?: string;
      symbol?: string;
      ticker?: string;
    }>;
  } | null;
  const rows = Array.isArray(cbPayload?.data) ? cbPayload.data : [];
  if (rows.length === 0) {
    return [];
  }

  const byAddr = new Map<
    string,
    { name: string; symbol: string; ticker: string }
  >();
  for (const row of rows) {
    const addr = String(row.contract_address ?? "").toLowerCase();
    const symbol = String(row.symbol ?? "").trim();
    const ticker = String(row.ticker ?? "").trim();
    if (addr && symbol && ticker) {
      byAddr.set(addr, {
        name: String(row.name ?? symbol).trim(),
        symbol,
        ticker
      });
    }
  }

  const addresses = [...byAddr.keys()];
  const liquidity = new Map<string, number>();
  const chunks: string[][] = [];
  for (let i = 0; i < addresses.length; i += 30) {
    chunks.push(addresses.slice(i, i + 30));
  }

  for (let i = 0; i < chunks.length; i += YAHOO_CONCURRENCY) {
    const wave = chunks.slice(i, i + YAHOO_CONCURRENCY);
    const payloads = await Promise.all(
      wave.map((chunk) =>
        fetchJson(`${DEXSCREENER_BASE_URL}${chunk.join(",")}`)
      )
    );
    for (const pairs of payloads) {
      if (!Array.isArray(pairs)) {
        continue;
      }
      const seenPairs = new Set<string>();
      for (const pair of pairs as Array<{
        baseToken?: { address?: string };
        liquidity?: { usd?: number };
        pairAddress?: string;
        quoteToken?: { address?: string };
      }>) {
        const pairAddr = String(pair?.pairAddress ?? "").toLowerCase();
        if (pairAddr) {
          if (seenPairs.has(pairAddr)) continue;
          seenPairs.add(pairAddr);
        }
        const usd = Number(pair?.liquidity?.usd ?? 0);
        if (!(Number.isFinite(usd) && usd > 0)) continue;
        for (const rawAddr of [
          pair?.baseToken?.address,
          pair?.quoteToken?.address
        ]) {
          const addr = String(rawAddr ?? "").toLowerCase();
          if (byAddr.has(addr)) {
            liquidity.set(addr, (liquidity.get(addr) ?? 0) + usd);
          }
        }
      }
    }
  }

  const assets: MarketAssetConfig[] = [];
  for (const [addr, info] of byAddr) {
    const liq = liquidity.get(addr) ?? 0;
    if (liq < MARKET_SIGNAL_MIN_LIQUIDITY_USD) continue;
    const yahooSymbol = yahooSymbolForStockTicker(info.ticker);
    if (!yahooSymbol) continue;
    assets.push({
      cashtag: info.symbol.startsWith("$") ? info.symbol : `$${info.symbol}`,
      group: "stocks",
      kind: "stock",
      liquidityUsd: Math.round(liq * 100) / 100,
      name: info.name,
      stockSlug: info.symbol.replace(/^\$/, ""),
      yahooSymbol
    });
  }

  return assets;
};

const fetchYahooSnapshots = async (
  assets: readonly MarketAssetConfig[]
): Promise<MarketQuoteSnapshot[]> => {
  const snapshots: MarketQuoteSnapshot[] = [];

  for (let i = 0; i < assets.length; i += YAHOO_CONCURRENCY) {
    const wave = assets.slice(i, i + YAHOO_CONCURRENCY);
    const waveResults = await Promise.all(
      wave.map(async (asset) => {
        const url = `${YAHOO_CHART_BASE_URL}${encodeURIComponent(asset.yahooSymbol)}?range=1y&interval=1d`;
        const payload = await fetchJson(url, {
          "User-Agent": YAHOO_USER_AGENT
        });
        return parseYahooChartSnapshot(asset, payload);
      })
    );
    for (const snap of waveResults) {
      if (snap) {
        snapshots.push(snap);
      }
    }
  }

  return snapshots;
};

const FEAR_GREED_API_URL = "https://api.alternative.me/fng/?limit=7";

const fetchFearGreedHistory = async (): Promise<FearGreedPoint[]> => {
  const payload = (await fetchJson(FEAR_GREED_API_URL)) as {
    data?: Array<{
      timestamp?: string;
      value?: string;
      value_classification?: string;
    }>;
  } | null;

  if (!Array.isArray(payload?.data)) {
    return [];
  }

  return payload.data
    .map((row) => ({
      classification: String(row.value_classification ?? "").trim(),
      timestamp: Number(row.timestamp ?? 0),
      value: Number(row.value)
    }))
    .filter((pt) => Number.isFinite(pt.value) && pt.timestamp > 0);
};

const renderCandidateSvg = (candidate: MarketSignalCandidate): string => {
  if (candidate.signalType === "daily_close_scorecard") {
    return renderCloseScorecardSvg(candidate);
  }
  if (
    candidate.signalType === "market_open" ||
    candidate.signalType === "market_close"
  ) {
    return renderMarketBellSvg(candidate);
  }
  if (candidate.signalType === "weekly_recap") {
    return renderWeeklyRecapSvg(candidate);
  }
  if (candidate.signalType === "fear_greed") {
    return renderFearGreedSvg(candidate);
  }
  return renderSingleSignalSvg(candidate);
};

Deno.serve(async (request) => {
  try {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders, status: 204 });
    }

    if (request.method !== "POST") {
      return jsonResponse(405, { message: "Method not allowed" });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const lensRpcUrl = Deno.env.get("LENS_RPC_URL") ?? DEFAULT_LENS_RPC_URL;

    if (!(supabaseUrl && serviceRoleKey)) {
      return jsonResponse(500, {
        message: "Supabase service is not configured"
      });
    }

    if (!isAuthorized(request, serviceRoleKey)) {
      return jsonResponse(401, { message: "Unauthorized" });
    }

    let body: MarketSignalRequestBody = {};
    try {
      body = (await request.json()) as MarketSignalRequestBody;
    } catch {
      body = {};
    }

    const mode: MarketSignalMode =
      body.mode === "close_scorecard" ||
      body.mode === "market_open" ||
      body.mode === "market_close" ||
      body.mode === "weekly_recap" ||
      body.mode === "fear_greed"
        ? body.mode
        : "intraday";
    const dryRun = body.dryRun === true;
    const now = new Date();
    const nowMs = now.getTime();

    if (
      (mode === "market_open" || mode === "market_close") &&
      !dryRun &&
      !isWithinUsBellWindow(mode, now)
    ) {
      return jsonResponse(200, {
        message: `Outside Eastern Time window for ${mode}`,
        mode,
        skipped: true
      });
    }
    const utcDayStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    const cooldownStart = new Date(nowMs - MARKET_SIGNAL_COOLDOWN_MS);

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: recentLogsRaw, error: logsError } = await supabase
      .from("hey_market_signal_log")
      .select("symbol, signal_type, posted_at")
      .eq("status", "posted")
      .gte("posted_at", cooldownStart.toISOString())
      .order("posted_at", { ascending: false });

    if (logsError) {
      return jsonResponse(500, {
        error: logsError.message,
        message: "Failed to read hey_market_signal_log"
      });
    }

    const recentLogs = (recentLogsRaw ?? []) as MarketSignalLogEntry[];
    const todayLogs = recentLogs.filter(
      (row) => Date.parse(row.posted_at) >= utcDayStart.getTime()
    );

    const budget = evaluateDailyBudget(mode, todayLogs, nowMs);
    if (!budget.allowed && !dryRun) {
      return jsonResponse(200, {
        budget,
        message: budget.reason ?? "Daily budget reached",
        mode,
        skipped: true
      });
    }

    let chosen: MarketSignalCandidate | null = null;
    let stockSnapshots: MarketQuoteSnapshot[] = [];
    let macroSnapshots: MarketQuoteSnapshot[] = [];

    if (mode === "market_open" || mode === "market_close") {
      macroSnapshots = await fetchYahooSnapshots(US_BELL_INDEX_ASSETS);

      if (!dryRun && !hasFreshUsSessionQuote(macroSnapshots, now)) {
        return jsonResponse(200, {
          budget,
          macroScanned: macroSnapshots.length,
          message: "No fresh U.S. session quote today (likely market holiday)",
          mode,
          skipped: true,
          stocksScanned: 0
        });
      }

      chosen = buildMarketBellSignal(
        mode === "market_open" ? "open" : "close",
        macroSnapshots,
        now
      );
    } else if (mode === "weekly_recap") {
      macroSnapshots = await fetchYahooSnapshots(WEEKLY_RECAP_ASSETS);
      chosen = buildWeeklyRecapSignal(macroSnapshots, now);
    } else if (mode === "fear_greed") {
      const [history, cryptoSnaps] = await Promise.all([
        fetchFearGreedHistory(),
        fetchYahooSnapshots(WEEKLY_RECAP_ASSETS.slice(0, 2))
      ]);
      macroSnapshots = cryptoSnaps;
      const btcSnap =
        cryptoSnaps.find((s) => s.asset.yahooSymbol === "BTC-USD") ?? null;
      const ethSnap =
        cryptoSnaps.find((s) => s.asset.yahooSymbol === "ETH-USD") ?? null;
      chosen = buildFearGreedSignal(
        history,
        btcSnap,
        ethSnap,
        recentLogs,
        nowMs,
        dryRun
      );
    } else {
      const tradableStocks = await loadTradableBaseStocks();
      [stockSnapshots, macroSnapshots] = await Promise.all([
        fetchYahooSnapshots(tradableStocks),
        fetchYahooSnapshots(MACRO_MARKET_ASSETS)
      ]);

      if (mode === "close_scorecard") {
        chosen = buildCloseScorecard(
          stockSnapshots,
          macroSnapshots,
          now.toISOString()
        );
      } else {
        const candidates = detectIntradaySignals(
          [...stockSnapshots, ...macroSnapshots],
          recentLogs,
          nowMs
        );
        chosen = candidates[0] ?? null;
      }
    }

    if (!chosen) {
      return jsonResponse(200, {
        budget,
        macroScanned: macroSnapshots.length,
        message: "No qualifying market signal met thresholds",
        mode,
        skipped: true,
        stocksScanned: stockSnapshots.length
      });
    }

    const svg = renderCandidateSvg(chosen);
    const pngBytes = await renderSvgToPng(svg);

    if (dryRun) {
      return jsonResponse(200, {
        budget,
        chartRendered: pngBytes !== null,
        chartSizeBytes: pngBytes?.byteLength ?? 0,
        dryRun: true,
        group: chosen.group,
        headline: chosen.headline,
        macroScanned: macroSnapshots.length,
        mode,
        postContent: chosen.postContent,
        signalType: chosen.signalType,
        stocksScanned: stockSnapshots.length,
        symbol: chosen.symbol
      });
    }

    const groupAddress = RSS_GROUP_ADDRESS_BY_GROUP[chosen.group];
    const feedAddress = RSS_GROUP_LENS_FEED_BY_GROUP[chosen.group];

    const postResult = await publishHeyPost({
      content: chosen.postContent,
      feedAddress,
      groupAddress,
      ...(pngBytes
        ? {
            image: {
              altTag: chosen.headline,
              bytes: pngBytes,
              mimeType: "image/png" as const
            }
          }
        : {}),
      lensAccount: resolveLensAccount(),
      lensRpcUrl,
      signerPrivateKey: resolveSignerPrivateKey(),
      title: chosen.postTitle
    });

    const { error: insertError } = await supabase
      .from("hey_market_signal_log")
      .insert({
        chart_attached: pngBytes !== null,
        create_tx_hash: postResult.createTxHash,
        fee_tx_hash: postResult.feeTxHash,
        headline: chosen.headline,
        hey_slug: postResult.heySlug,
        lens_post_id: postResult.lensPostId,
        posted_at: new Date().toISOString(),
        signal_type: chosen.signalType,
        status: "posted",
        symbol: chosen.symbol,
        target_group: chosen.group
      });

    if (insertError) {
      console.error("Failed to insert hey_market_signal_log:", insertError);
    }

    return jsonResponse(200, {
      chartAttached: pngBytes !== null,
      group: chosen.group,
      headline: chosen.headline,
      heySlug: postResult.heySlug,
      lensPostId: postResult.lensPostId,
      mode,
      signalType: chosen.signalType,
      symbol: chosen.symbol
    });
  } catch (error) {
    console.error("hey-market-signals failed:", error);
    return jsonResponse(500, {
      error: error instanceof Error ? error.message : String(error),
      message: "Market signals run failed"
    });
  }
});
