/**
 * Fills `tokenized_stock_markets`: pool depth and DEX price from DexScreener,
 * and whether any of Hey's trade providers (Relay, 0x, Uniswap, KyberSwap,
 * ParaSwap, LI.FI) can route a $1 USDC buy at a fair price, for every
 * tokenized stock in Hey's catalog. Runs every minute from pg_cron. New stocks are checked first,
 * then each answer once it is a day old, a few at a time, so the sources' rate
 * limits are never the user's problem and a stock can join or leave the list.
 *
 * A source that throttles or fails changes nothing: the last answer stays, so
 * the "Buyable on Hey" list cannot flicker on a bad minute.
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import { isRelayKeyRefused, RELAY_QUOTE_URL } from "../_shared/relayQuote.ts";
import {
  combineRouteAnswers,
  DEXSCREENER_BATCH,
  DEXSCREENER_BATCHES_PER_RUN,
  judgeStockQuote,
  normalizeContract,
  parseDexScreenerPairs,
  pickDue,
  RELAY_PROBE_AMOUNT,
  RELAY_PROBES_PER_RUN,
  ROUTE_PROBE_CONCURRENCY,
  routeAnswerFromStatus,
  type StockMarketRow,
  type StockRouteAnswer,
  type StockRouteProvider
} from "../_shared/stockMarketsScan.ts";

const HEY_STOCKS_CATALOG_URL = "https://hey.xyz/stocks?fast=1";
const DEXSCREENER_URL = "https://api.dexscreener.com/tokens/v1/base/";
const ZEROX_PRICE_URL = "https://api.0x.org/swap/allowance-holder/price";
const UNISWAP_QUOTE_URL = "https://trade-api.gateway.uniswap.org/v1/quote";
const KYBERSWAP_ROUTES_URL =
  "https://aggregator-api.kyberswap.com/base/api/v1/routes";
const PARASWAP_PRICES_URL = "https://api.paraswap.io/prices";
const LIFI_QUOTE_URL = "https://li.quest/v1/quote";
const ALCHEMY_BASE_URL = "https://base-mainnet.g.alchemy.com/v2/";
const PUBLIC_BASE_RPC_URL = "https://mainnet.base.org";
const BASE_CHAIN_ID = 8453;
const USDC_BASE = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
/**
 * Quotes need a taker; nothing is signed or sent. The shared burn address
 * (0x…dEaD) is what every integrator's probes use, and Relay throttled every
 * probe made in its name (a 429 on the first request of each minute while
 * users' own quotes went through). Hey's own app address stands in instead.
 */
const PROBE_USER = "0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA";
const UPSTREAM_TIMEOUT_MS = 10_000;
/** The aggregators after Relay are asked together, each within this. */
const AGGREGATOR_TIMEOUT_MS = 6_000;

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: { "Content-Type": "application/json" },
    status
  });

const isAuthorized = (request: Request, serviceRoleKey: string): boolean => {
  const authorization = request.headers.get("Authorization")?.trim() ?? "";
  const cronSecret = request.headers.get("x-cron-secret")?.trim() ?? "";
  const configuredCronSecret = Deno.env.get("HEY_RSS_CRON_SECRET")?.trim();

  if (authorization === `Bearer ${serviceRoleKey}`) {
    return true;
  }
  return Boolean(
    configuredCronSecret &&
      cronSecret.length > 0 &&
      cronSecret === configuredCronSecret
  );
};

interface CatalogStock {
  contract: string;
  /** The share's price per token (Coinbase NAV or Yahoo), for the fair check. */
  priceUsd: number | null;
}

const loadCatalog = async (): Promise<CatalogStock[]> => {
  try {
    const response = await fetch(HEY_STOCKS_CATALOG_URL, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
    });
    if (!response.ok) {
      return [];
    }
    const payload = (await response.json()) as {
      tokens?: Array<{
        contractAddress?: unknown;
        price?: unknown;
        priceSource?: unknown;
      }>;
    };
    const stocks = new Map<string, CatalogStock>();
    for (const token of payload.tokens ?? []) {
      const contract = normalizeContract(token.contractAddress);
      if (!contract) {
        continue;
      }
      // Only a share price is a reference; a DEX quote would vouch for itself.
      const isSharePrice =
        token.priceSource === "coinbase" || token.priceSource === "yahoo";
      const price = typeof token.price === "number" ? token.price : null;
      stocks.set(contract, {
        contract,
        priceUsd: isSharePrice && price !== null && price > 0 ? price : null
      });
    }
    return [...stocks.values()];
  } catch {
    return [];
  }
};

const fetchDexScreener = async (chunk: string[]): Promise<unknown | null> => {
  try {
    const response = await fetch(DEXSCREENER_URL + chunk.join(","), {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
};

interface ProviderKeys {
  lifi: string | null;
  relay: string | null;
  uniswap: string | null;
  zerox: string | null;
}

type ProbeResult = { answer: StockRouteAnswer; throttleDetail?: string };

const readAmount = (value: unknown): bigint | null => {
  if (typeof value !== "string" && typeof value !== "number") {
    return null;
  }
  const text = String(value).trim();
  return /^[0-9]{1,78}$/.test(text) ? BigInt(text) : null;
};

const fetchProbe = async (
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<{ body: any; status: number }> => {
  try {
    const response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs)
    });
    const text = await response.text().catch(() => "");
    let body: any = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text.slice(0, 300);
    }
    return { body, status: response.status };
  } catch {
    return { body: null, status: 0 };
  }
};

/** The token's decimals, read once per run (tokenized stocks use 8). */
const readDecimals = async (
  contract: string,
  alchemyKey: string | null
): Promise<number | null> => {
  const { body, status } = await fetchProbe(
    alchemyKey ? `${ALCHEMY_BASE_URL}${alchemyKey}` : PUBLIC_BASE_RPC_URL,
    {
      body: JSON.stringify({
        id: 1,
        jsonrpc: "2.0",
        method: "eth_call",
        params: [{ data: "0x313ce567", to: contract }, "latest"]
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST"
    },
    AGGREGATOR_TIMEOUT_MS
  );
  if (status !== 200 || typeof body?.result !== "string") {
    return null;
  }
  try {
    const decimals = Number(BigInt(body.result));
    return decimals >= 0 && decimals <= 36 ? decimals : null;
  } catch {
    return null;
  }
};

interface ProbeContext {
  contract: string;
  decimals: number | null;
  keys: ProviderKeys;
  priceUsd: number | null;
}

const judge = (amount: bigint | null, context: ProbeContext) =>
  judgeStockQuote(amount, context.decimals, context.priceUsd);

const probeRelay = async (context: ProbeContext): Promise<ProbeResult> => {
  const { body, status } = await fetchProbe(
    RELAY_QUOTE_URL,
    {
      body: JSON.stringify({
        amount: RELAY_PROBE_AMOUNT,
        destinationChainId: BASE_CHAIN_ID,
        destinationCurrency: context.contract,
        originChainId: BASE_CHAIN_ID,
        originCurrency: USDC_BASE,
        tradeType: "EXACT_INPUT",
        user: PROBE_USER
      }),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-api-key": context.keys.relay ?? ""
      },
      method: "POST"
    },
    UPSTREAM_TIMEOUT_MS
  );
  if (status === 429) {
    // Relay says why it throttled (App budget, keyless bucket, ...): keep it.
    return {
      answer: "unknown",
      throttleDetail:
        typeof body === "string" ? body : JSON.stringify(body).slice(0, 300)
    };
  }
  if (isRelayKeyRefused(status)) {
    console.error("Relay route probe: RELAY_API_KEY was not accepted");
  }
  if (status >= 200 && status < 300) {
    return {
      answer: judge(readAmount(body?.details?.currencyOut?.amount), context)
    };
  }
  return { answer: routeAnswerFromStatus(status) };
};

const probeZeroX = async (context: ProbeContext): Promise<ProbeResult> => {
  const params = new URLSearchParams({
    buyToken: context.contract,
    chainId: String(BASE_CHAIN_ID),
    sellAmount: RELAY_PROBE_AMOUNT,
    sellToken: USDC_BASE,
    taker: PROBE_USER
  });
  const { body, status } = await fetchProbe(
    `${ZEROX_PRICE_URL}?${params.toString()}`,
    {
      headers: {
        "0x-api-key": context.keys.zerox ?? "",
        "0x-version": "v2",
        Accept: "application/json"
      }
    },
    AGGREGATOR_TIMEOUT_MS
  );
  if (status === 200) {
    if (body?.liquidityAvailable === false) {
      return { answer: "refused" };
    }
    return { answer: judge(readAmount(body?.buyAmount), context) };
  }
  return { answer: routeAnswerFromStatus(status) };
};

const probeUniswap = async (context: ProbeContext): Promise<ProbeResult> => {
  const { body, status } = await fetchProbe(
    UNISWAP_QUOTE_URL,
    {
      body: JSON.stringify({
        amount: RELAY_PROBE_AMOUNT,
        protocols: ["V2", "V3", "V4"],
        swapper: PROBE_USER,
        tokenIn: USDC_BASE,
        tokenInChainId: BASE_CHAIN_ID,
        tokenOut: context.contract,
        tokenOutChainId: BASE_CHAIN_ID,
        type: "EXACT_INPUT"
      }),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-api-key": context.keys.uniswap ?? ""
      },
      method: "POST"
    },
    AGGREGATOR_TIMEOUT_MS
  );
  if (status === 200) {
    const quote = body?.quote;
    const amount =
      readAmount(quote?.output?.amount) ??
      readAmount(quote?.orderInfo?.outputs?.[0]?.startAmount);
    return { answer: judge(amount, context) };
  }
  return { answer: routeAnswerFromStatus(status) };
};

const probeKyberSwap = async (context: ProbeContext): Promise<ProbeResult> => {
  const params = new URLSearchParams({
    amountIn: RELAY_PROBE_AMOUNT,
    tokenIn: USDC_BASE,
    tokenOut: context.contract
  });
  const { body, status } = await fetchProbe(
    `${KYBERSWAP_ROUTES_URL}?${params.toString()}`,
    { headers: { Accept: "application/json", "x-client-id": "hey-xyz" } },
    AGGREGATOR_TIMEOUT_MS
  );
  if (status === 200 && body?.code === 0) {
    return {
      answer: judge(readAmount(body?.data?.routeSummary?.amountOut), context)
    };
  }
  // Kyber answers "route not found" with a 4xx (or a non-zero code).
  return {
    answer: status === 200 ? "refused" : routeAnswerFromStatus(status)
  };
};

const probeParaSwap = async (context: ProbeContext): Promise<ProbeResult> => {
  if (context.decimals === null) {
    // ParaSwap needs the token's decimals to quote at all.
    return { answer: "unknown" };
  }
  const params = new URLSearchParams({
    amount: RELAY_PROBE_AMOUNT,
    destDecimals: String(context.decimals),
    destToken: context.contract,
    network: String(BASE_CHAIN_ID),
    side: "SELL",
    srcDecimals: "6",
    srcToken: USDC_BASE,
    version: "6.2"
  });
  const { body, status } = await fetchProbe(
    `${PARASWAP_PRICES_URL}?${params.toString()}`,
    { headers: { Accept: "application/json" } },
    AGGREGATOR_TIMEOUT_MS
  );
  if (status === 200) {
    return {
      answer: judge(readAmount(body?.priceRoute?.destAmount), context)
    };
  }
  return { answer: routeAnswerFromStatus(status) };
};

const probeLifi = async (context: ProbeContext): Promise<ProbeResult> => {
  const params = new URLSearchParams({
    fromAddress: PROBE_USER,
    fromAmount: RELAY_PROBE_AMOUNT,
    fromChain: String(BASE_CHAIN_ID),
    fromToken: USDC_BASE,
    toChain: String(BASE_CHAIN_ID),
    toToken: context.contract
  });
  const { body, status } = await fetchProbe(
    `${LIFI_QUOTE_URL}?${params.toString()}`,
    {
      headers: {
        Accept: "application/json",
        ...(context.keys.lifi ? { "x-lifi-api-key": context.keys.lifi } : {})
      }
    },
    AGGREGATOR_TIMEOUT_MS
  );
  if (status === 200) {
    return { answer: judge(readAmount(body?.estimate?.toAmount), context) };
  }
  return { answer: routeAnswerFromStatus(status) };
};

const AGGREGATOR_PROBES: Array<{
  needsKey?: keyof ProviderKeys;
  probe: (context: ProbeContext) => Promise<ProbeResult>;
  provider: StockRouteProvider;
}> = [
  { needsKey: "zerox", probe: probeZeroX, provider: "zerox" },
  { needsKey: "uniswap", probe: probeUniswap, provider: "uniswap" },
  { probe: probeKyberSwap, provider: "kyberswap" },
  { probe: probeParaSwap, provider: "paraswap" },
  { probe: probeLifi, provider: "lifi" }
];

/**
 * One stock's route verdict. Relay first: a fair route there settles it in
 * one request. Otherwise the aggregators are asked together. A provider
 * without its API key is skipped, not counted as a refusal.
 */
const probeStockRoute = async (
  context: ProbeContext,
  relayThrottled: boolean
): Promise<{
  answers: Array<{ answer: StockRouteAnswer; provider: StockRouteProvider }>;
  relayThrottleDetail: string | null;
}> => {
  const answers: Array<{
    answer: StockRouteAnswer;
    provider: StockRouteProvider;
  }> = [];
  let relayThrottleDetail: string | null = null;

  if (!relayThrottled && context.keys.relay !== null) {
    const relay = await probeRelay(context);
    if (relay.throttleDetail !== undefined) {
      relayThrottleDetail = relay.throttleDetail;
    }
    answers.push({ answer: relay.answer, provider: "relay" });
    if (relay.answer === "route") {
      return { answers, relayThrottleDetail };
    }
  }

  const probes = AGGREGATOR_PROBES.filter(
    ({ needsKey }) => !needsKey || context.keys[needsKey] !== null
  );
  const results = await Promise.all(probes.map(({ probe }) => probe(context)));
  results.forEach((result, index) => {
    answers.push({ answer: result.answer, provider: probes[index].provider });
  });

  return { answers, relayThrottleDetail };
};

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { error: "Supabase is not configured" });
  }
  if (!isAuthorized(request, serviceRoleKey)) {
    return jsonResponse(401, { error: "Unauthorized" });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false }
  });
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // New stocks join the table with nothing known; existing rows are untouched.
  const catalogStocks = await loadCatalog();
  const catalog = catalogStocks.map((stock) => stock.contract);
  const priceByContract = new Map(
    catalogStocks.map((stock) => [stock.contract, stock.priceUsd])
  );
  if (catalog.length > 0) {
    await supabase.from("tokenized_stock_markets").upsert(
      catalog.map((contract_address) => ({ contract_address })),
      { ignoreDuplicates: true, onConflict: "contract_address" }
    );
  }

  const { data, error } = await supabase
    .from("tokenized_stock_markets")
    .select(
      "contract_address, liquidity_checked_at, route_checked_at, relay_routable"
    );
  if (error) {
    return jsonResponse(500, { error: error.message });
  }
  const rows = (data ?? []) as StockMarketRow[];

  // Pool depth: a failed batch writes nothing for its contracts.
  const liquidityDue = pickDue(
    rows,
    "liquidity",
    nowMs,
    DEXSCREENER_BATCH * DEXSCREENER_BATCHES_PER_RUN
  );
  const chunks: string[][] = [];
  for (let index = 0; index < liquidityDue.length; index += DEXSCREENER_BATCH) {
    chunks.push(liquidityDue.slice(index, index + DEXSCREENER_BATCH));
  }
  const payloads = await Promise.all(chunks.map(fetchDexScreener));
  const liquidityUpdates: Record<string, unknown>[] = [];
  chunks.forEach((chunk, index) => {
    const payload = payloads[index];
    if (payload === null) {
      return;
    }
    for (const [contract, snapshot] of parseDexScreenerPairs(payload, chunk)) {
      liquidityUpdates.push({
        contract_address: contract,
        liquidity_checked_at: nowIso,
        liquidity_usd: snapshot.liquidityUsd,
        price_usd: snapshot.priceUsd,
        updated_at: nowIso,
        volume_24h_usd: snapshot.volume24hUsd
      });
    }
  });
  if (liquidityUpdates.length > 0) {
    await supabase
      .from("tokenized_stock_markets")
      .upsert(liquidityUpdates, { onConflict: "contract_address" });
  }

  // Routes: each due stock asks Relay, then the other providers. Two stocks at
  // a time keeps a run inside the cron's minute. Once Relay throttles, the rest
  // of the run leaves Relay out and asks only the others, so Relay's shared
  // budget stays with real trades.
  const keys: ProviderKeys = {
    lifi: Deno.env.get("LIFI_API_KEY")?.trim() || null,
    relay: Deno.env.get("RELAY_API_KEY")?.trim() || null,
    uniswap: Deno.env.get("UNISWAP_API_KEY")?.trim() || null,
    zerox: Deno.env.get("ZEROX_API_KEY")?.trim() || null
  };
  const alchemyKey = Deno.env.get("ALCHEMY_API_KEY")?.trim() || null;
  const routeDue = pickDue(rows, "route", nowMs, RELAY_PROBES_PER_RUN);
  let routesAnswered = 0;
  let throttled = false;
  let throttleDetail: string | null = null;
  const providerHits: Partial<Record<StockRouteProvider, number>> = {};

  const probeOne = async (contract: string) => {
    const context: ProbeContext = {
      contract,
      decimals: await readDecimals(contract, alchemyKey),
      keys,
      priceUsd: priceByContract.get(contract) ?? null
    };
    const { answers, relayThrottleDetail } = await probeStockRoute(
      context,
      throttled
    );
    if (relayThrottleDetail !== null) {
      throttled = true;
      throttleDetail = relayThrottleDetail;
      console.error("Relay route probe throttled:", relayThrottleDetail);
    }
    const verdict = combineRouteAnswers(answers);
    if (verdict.routable === null) {
      return;
    }
    if (verdict.provider) {
      providerHits[verdict.provider] =
        (providerHits[verdict.provider] ?? 0) + 1;
    }
    routesAnswered++;
    await supabase
      .from("tokenized_stock_markets")
      .update({
        relay_routable: verdict.routable,
        route_checked_at: new Date().toISOString(),
        route_provider: verdict.provider,
        updated_at: new Date().toISOString()
      })
      .eq("contract_address", contract);
  };

  for (
    let index = 0;
    index < routeDue.length;
    index += ROUTE_PROBE_CONCURRENCY
  ) {
    await Promise.all(
      routeDue.slice(index, index + ROUTE_PROBE_CONCURRENCY).map(probeOne)
    );
  }

  return jsonResponse(200, {
    catalog: catalog.length,
    liquidityChecked: liquidityUpdates.length,
    providerHits,
    providerKeys: {
      lifi: keys.lifi !== null,
      relay: keys.relay !== null,
      uniswap: keys.uniswap !== null,
      zerox: keys.zerox !== null
    },
    routesAnswered,
    routesAsked: routeDue.length,
    throttleDetail,
    throttled
  });
});
