import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  clientIpFromRequest,
  consumeEdgeRateLimit,
  hashRateLimitKeyPart,
  rateLimitedJsonResponse
} from "../_shared/edgeRateLimit.ts";
import {
  isRelayKeyRefused,
  isRelayRefusal,
  RELAY_QUOTE_URL,
  readRelaySteps
} from "../_shared/relayQuote.ts";

/**
 * Server-side proxy for the Relay quote API on Base.
 *
 * Two reasons this cannot live in the browser: the API key is a shared,
 * rate-limited credential that must never reach a client bundle, and pinning the
 * chain and the currencies here is what keeps this endpoint a stock trade proxy
 * rather than an open swap endpoint that spends Hey's rate limit on arbitrary
 * pairs.
 *
 * Relay answers a quote with a `steps` recipe — calldata included — so unlike
 * the Uniswap proxy it replaced there is no second `/swap` round trip: the sheet
 * walks the steps it is given. Same-chain ERC-20 to ERC-20 returns `approve`
 * then `swap`, native ETH to a token returns a single `swap`.
 *
 * Two request shapes, matching Relay's own guidance for keeping volume down: an
 * `indicative` request prices a trade for the sheet as the amount is typed and
 * carries no calldata, and only a committed trade asks for the executable
 * recipe. Identical in-flight requests share one upstream call, and throttles
 * are retried with jittered backoff rather than immediately.
 */
const RELAY_TIMEOUT_MS = 12_000;
/**
 * Relay throttles per App, so a `429` is answered with a jittered backoff rather
 * than an immediate re-send: re-trying in lockstep is what turns one throttle
 * into a sustained one. Two retries is the whole budget — past that the caller
 * is better served by "no quote" than by waiting on a throttled host.
 */
const RELAY_MAX_ATTEMPTS = 3;
const RELAY_BACKOFF_BASE_MS = 300;
const RELAY_BACKOFF_MAX_MS = 2_000;
const BASE_CHAIN_ID = 8453;
const RATE_LIMIT = 90;
const RATE_WINDOW_SECONDS = 60;
/**
 * Basis points, the unit Relay takes (1/100th of a percent). Matches
 * `STOCK_TRADE_SLIPPAGE_BPS` on the client, and is set here rather than accepted
 * from the caller so a request cannot widen its own slippage tolerance.
 */
const DEFAULT_SLIPPAGE_BPS = 200;
const NATIVE_ETH_ADDRESS = "0x0000000000000000000000000000000000000000";
const BASE_USDC_ADDRESS = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const UINT_PATTERN = /^[0-9]{1,78}$/;
/**
 * Every Coinbase B20 tokenized equity shares this prefix, so it is what tells a
 * stock leg from a cash leg. Checked on both sides of the trade: one leg must be
 * a stock and the other must be cash, which is the only pair this proxy will
 * quote.
 */
const B20_STOCK_PREFIX = /^0xb2000000000000000000[a-fA-F0-9]{20}$/;
/**
 * A recipe longer than this is not a stock trade. The chains we serve return at
 * most two steps, so anything past the cap is junk rather than a route.
 */
const MAX_STEPS = 8;

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "accept, authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

interface RelayQuoteRequest {
  amount?: unknown;
  destinationCurrency?: unknown;
  /**
   * `true` for the preview quote the sheet shows while the amount is being
   * typed: Relay answers with the expected output and no executable steps, which
   * is both cheaper for Relay and impossible to sign by accident.
   */
  indicative?: unknown;
  originCurrency?: unknown;
  user?: unknown;
}

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    },
    status
  });

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

/** Lowercase, because the caller may send either spelling and Relay takes both. */
const normalizeAddress = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return EVM_ADDRESS_PATTERN.test(trimmed) ? trimmed.toLowerCase() : null;
};

const normalizeAmount = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  if (!(UINT_PATTERN.test(trimmed) && BigInt(trimmed) > 0n)) {
    return null;
  }

  return trimmed;
};

const isStockToken = (address: string): boolean =>
  B20_STOCK_PREFIX.test(address);

const isCashToken = (address: string): boolean =>
  address === BASE_USDC_ADDRESS || address === NATIVE_ETH_ADDRESS;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Half fixed, half random, so concurrent callers do not retry together. */
const backoffDelayMs = (attempt: number): number => {
  const window = Math.min(
    RELAY_BACKOFF_MAX_MS,
    RELAY_BACKOFF_BASE_MS * 2 ** (attempt - 1)
  );

  return Math.round(window * (0.5 + Math.random() * 0.5));
};

/** `Retry-After` in seconds or as an HTTP date; ignored when unreadable. */
const readRetryAfterMs = (header: string | null): number | null => {
  if (!header) {
    return null;
  }

  const trimmed = header.trim();
  const seconds = Number(trimmed);

  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(RELAY_BACKOFF_MAX_MS, seconds * 1000);
  }

  const date = Date.parse(trimmed);

  if (Number.isNaN(date)) {
    return null;
  }

  return Math.min(RELAY_BACKOFF_MAX_MS, Math.max(0, date - Date.now()));
};

interface RelayCallResult {
  body: unknown;
  ok: boolean;
  status: number;
}

const postRelayQuoteOnce = async (
  apiKey: string,
  payload: Record<string, unknown>
): Promise<RelayCallResult & { retryAfterMs: number | null }> => {
  try {
    const response = await fetch(RELAY_QUOTE_URL, {
      body: JSON.stringify(payload),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-api-key": apiKey
      },
      method: "POST",
      signal: AbortSignal.timeout(RELAY_TIMEOUT_MS)
    });

    const text = await response.text().catch(() => "");
    let body: unknown = null;

    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    if (!(response.ok || isRelayRefusal(response.status))) {
      console.error("Relay quote failed:", response.status, text.slice(0, 500));
    }

    return {
      body,
      ok: response.ok,
      retryAfterMs: readRetryAfterMs(response.headers.get("retry-after")),
      status: response.status
    };
  } catch (error) {
    // A timeout or a dropped connection is worth the same backoff a throttle is.
    console.error("Relay quote request failed:", error);

    return { body: null, ok: false, retryAfterMs: null, status: 0 };
  }
};

/**
 * A quote with the backoff the docs ask for, plus one shared promise per
 * distinct payload.
 *
 * The dedupe is exact on purpose: two callers quoting the same amount, pair and
 * wallet are asking the same question, so the second waits on the first instead
 * of buying a second rate-limit slot. Retries are confined to `429`, `5xx` and
 * transport failures — a `4xx` refusal is an answer, and repeating it only
 * spends the budget the docs are protecting.
 */
const inFlightQuotes = new Map<string, Promise<RelayCallResult>>();

const postRelayQuote = async (
  apiKey: string,
  payload: Record<string, unknown>
): Promise<RelayCallResult> => {
  const key = JSON.stringify(payload);
  const shared = inFlightQuotes.get(key);

  if (shared) {
    return shared;
  }

  const pending = (async (): Promise<RelayCallResult> => {
    for (let attempt = 1; ; attempt++) {
      const result = await postRelayQuoteOnce(apiKey, payload);
      const isRetryable =
        result.status === 0 || result.status === 429 || result.status >= 500;

      if (result.ok || !isRetryable || attempt >= RELAY_MAX_ATTEMPTS) {
        return {
          body: result.body,
          ok: result.ok,
          status: result.status
        };
      }

      await sleep(result.retryAfterMs ?? backoffDelayMs(attempt));
    }
  })().finally(() => {
    inFlightQuotes.delete(key);
  });

  inFlightQuotes.set(key, pending);

  return pending;
};

/** The upstream status a caller should see for a failed Relay call. */
const upstreamStatus = (status: number): number =>
  status === 429 || status >= 500 ? status : 502;

const handleQuote = async (
  apiKey: string | null,
  body: RelayQuoteRequest
): Promise<Response> => {
  const user = normalizeAddress(body.user);
  const originCurrency = normalizeAddress(body.originCurrency);
  const destinationCurrency = normalizeAddress(body.destinationCurrency);
  const amount = normalizeAmount(body.amount);
  const isIndicative = body.indicative === true;

  if (!(user && originCurrency && destinationCurrency && amount)) {
    return jsonResponse(400, { message: "Invalid quote request" });
  }

  /**
   * One leg is the share and the other is the cash it settles in. Anything else
   * — stock against stock, or two arbitrary tokens — is not a trade this app
   * offers, and quoting it would let a caller spend Hey's rate limit on pairs it
   * never shows.
   */
  const isStockTrade =
    (isStockToken(originCurrency) && isCashToken(destinationCurrency)) ||
    (isCashToken(originCurrency) && isStockToken(destinationCurrency));

  if (!isStockTrade) {
    return jsonResponse(400, { message: "Invalid quote request" });
  }

  if (!apiKey) {
    console.error("Relay trade: RELAY_API_KEY is not set");
    return jsonResponse(503, { message: "Relay is not configured" });
  }

  const {
    body: result,
    ok,
    status
  } = await postRelayQuote(apiKey, {
    amount,
    destinationChainId: BASE_CHAIN_ID,
    destinationCurrency,
    ...(isIndicative ? { indicativeQuote: true } : {}),
    originChainId: BASE_CHAIN_ID,
    originCurrency,
    slippageTolerance: String(DEFAULT_SLIPPAGE_BPS),
    tradeType: "EXACT_INPUT",
    user
  });

  if (!ok) {
    const error = asRecord(result);
    const errorCode =
      typeof error?.errorCode === "string" ? error.errorCode : null;
    const message =
      typeof error?.message === "string" ? error.message : "Quote failed";

    if (isRelayKeyRefused(status)) {
      console.error("Relay trade: RELAY_API_KEY was not accepted");
    }

    // Relay returns 400/404 for normal trade refusals (AMOUNT_TOO_LOW,
    // NO_SWAP_ROUTES_FOUND, INSUFFICIENT_LIQUIDITY, etc.). Answer 200 with a
    // null quote — matching `relay-bridge`, `lifi`, and `across` — so browsers
    // do not log spurious 502s while a refused key, 429 and 5xx remain errors.
    if (isRelayRefusal(status)) {
      return jsonResponse(200, {
        error: errorCode,
        message,
        quote: null
      });
    }

    return jsonResponse(upstreamStatus(status), {
      error: errorCode,
      message
    });
  }

  const quoteResponse = asRecord(result);
  const details = asRecord(quoteResponse?.details);
  const currencyOut = asRecord(details?.currencyOut);
  const amountOut =
    typeof currencyOut?.amount === "string"
      ? normalizeAmount(currencyOut.amount)
      : null;

  if (!amountOut) {
    return jsonResponse(200, { quote: null });
  }

  /**
   * A preview quote is priced, not executable: Relay returns no steps for it, so
   * it is answered with an empty recipe and the client knows to ask again before
   * it signs anything. That second ask is the only one that carries calldata.
   */
  if (isIndicative) {
    return jsonResponse(200, {
      quote: {
        amountOut,
        indicative: true,
        requestId:
          typeof quoteResponse?.requestId === "string"
            ? quoteResponse.requestId
            : null,
        steps: []
      }
    });
  }

  /**
   * Every step has to translate into a transaction this sheet can sign. A
   * signature step — a permit, which the app never asks for and the client has
   * no prompt for — or a malformed call means the recipe cannot be followed, and
   * a half-executed one could take the approval without the swap. So it degrades
   * to "no quote" rather than to a partial trade. The chain is pinned as well: a
   * step pointing anywhere but Base would be signed by a client that only ever
   * meant to trade on Base, and none of them is a plain transfer of coins.
   */
  const recipe = readRelaySteps(quoteResponse?.steps, MAX_STEPS);

  if (
    !recipe?.every(
      ({ chainId, data }) => chainId === BASE_CHAIN_ID && data !== "0x"
    )
  ) {
    return jsonResponse(200, { quote: null });
  }

  const steps = recipe.map(({ data, id, to, value }) => ({
    data,
    id,
    to,
    value
  }));

  return jsonResponse(200, {
    quote: {
      amountOut,
      requestId:
        typeof quoteResponse?.requestId === "string"
          ? quoteResponse.requestId
          : null,
      steps
    }
  });
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders, status: 204 });
  }

  if (request.method !== "POST") {
    return jsonResponse(405, { message: "Method not allowed" });
  }

  let body: RelayQuoteRequest;

  try {
    body = (await request.json()) as RelayQuoteRequest;
  } catch {
    return jsonResponse(400, { message: "Invalid JSON body" });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = JSON.parse(
    Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"
  )["mysecret"];

  const supabase =
    supabaseUrl && serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey)
      : null;

  if (supabase) {
    const allowed = await consumeEdgeRateLimit(
      supabase,
      `relay-trade:${await hashRateLimitKeyPart(clientIpFromRequest(request))}`,
      RATE_LIMIT,
      RATE_WINDOW_SECONDS
    );

    if (!allowed) {
      return rateLimitedJsonResponse(corsHeaders, RATE_WINDOW_SECONDS);
    }
  }

  try {
    return await handleQuote(
      Deno.env.get("RELAY_API_KEY")?.trim() || null,
      body
    );
  } catch (error) {
    console.error("Relay trade proxy error:", error);
    return jsonResponse(502, { message: "Relay request failed" });
  }
});
