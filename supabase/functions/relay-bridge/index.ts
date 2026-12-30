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
  readRelayFeeUsd,
  readRelaySteps,
  readRelayUsd
} from "../_shared/relayQuote.ts";

/**
 * Server-side proxy for Relay bridge quotes.
 *
 * `relay-trade` stays a Base stock proxy. This function quotes arbitrary EVM
 * pairs the bridge page already shows, keeps the API key off the client, and
 * returns only transactions the wallet can sign.
 */
const RELAY_STATUS_URL = "https://api.relay.link/intents/status/v3";
const RELAY_TIMEOUT_MS = 12_000;
const RELAY_MAX_ATTEMPTS = 3;
const RELAY_BACKOFF_BASE_MS = 300;
const RELAY_BACKOFF_MAX_MS = 2_000;
const RATE_LIMIT = 60;
const RATE_WINDOW_SECONDS = 60;
const DEFAULT_SLIPPAGE_BPS = 50;
const MAX_SLIPPAGE_BPS = 5000;
/** Ten dollars, in the millionths Relay counts them in. */
const MAX_TOPUP_AMOUNT = 10_000_000n;
const MAX_STEPS = 8;
const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const UINT_PATTERN = /^[0-9]{1,78}$/;
const REQUEST_ID_PATTERN = /^[A-Za-z0-9:_-]{8,128}$/;

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "accept, authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

interface RelayBridgeRequest {
  action?: unknown;
  amount?: unknown;
  destinationChainId?: unknown;
  destinationCurrency?: unknown;
  originChainId?: unknown;
  originCurrency?: unknown;
  recipient?: unknown;
  requestId?: unknown;
  /** Hundredths of a percent the price may slip. */
  slippageBps?: unknown;
  /** Millionths of a dollar to deliver as the destination's native coin. */
  topupGasAmount?: unknown;
  user?: unknown;
  /** What has to arrive. `amount` is then ignored, and the answer names the price. */
  wantedOut?: unknown;
}

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status
  });

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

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

const normalizeChainId = (value: unknown): number | null => {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^[0-9]{1,12}$/.test(value.trim())
        ? Number(value.trim())
        : null;

  if (numeric === null || !Number.isInteger(numeric) || numeric <= 0) {
    return null;
  }

  return numeric;
};

const upstreamStatus = (status: number): number =>
  status === 429 || status >= 500 ? status : 502;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const backoffDelayMs = (attempt: number): number => {
  const window = Math.min(
    RELAY_BACKOFF_MAX_MS,
    RELAY_BACKOFF_BASE_MS * 2 ** (attempt - 1)
  );

  return Math.round(window * (0.5 + Math.random() * 0.5));
};

const readRetryAfterMs = (header: string | null): number | null => {
  if (!header) {
    return null;
  }

  const seconds = Number(header.trim());

  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(RELAY_BACKOFF_MAX_MS, seconds * 1000);
  }

  return null;
};

interface RelayCallResult {
  body: unknown;
  ok: boolean;
  status: number;
}

const relayHeaders = (apiKey: string | null): Record<string, string> => {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json"
  };

  if (apiKey) {
    headers["x-api-key"] = apiKey;
  }

  return headers;
};

const callRelay = async (
  apiKey: string | null,
  url: string,
  init: RequestInit
): Promise<RelayCallResult & { retryAfterMs: number | null }> => {
  try {
    const response = await fetch(url, {
      ...init,
      headers: { ...relayHeaders(apiKey), ...(init.headers ?? {}) },
      signal: AbortSignal.timeout(RELAY_TIMEOUT_MS)
    });
    const text = await response.text().catch(() => "");
    let body: unknown = null;

    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    if (!response.ok) {
      console.error(
        "Relay bridge failed:",
        response.status,
        text.slice(0, 500)
      );
    }

    return {
      body,
      ok: response.ok,
      retryAfterMs: readRetryAfterMs(response.headers.get("retry-after")),
      status: response.status
    };
  } catch (error) {
    console.error("Relay bridge request failed:", error);

    return { body: null, ok: false, retryAfterMs: null, status: 0 };
  }
};

/**
 * One shared promise per identical quote, as in `relay-trade`: the App's
 * `/quote` budget (50 a minute) is shared by bridge quotes, stock trades and
 * the server's route probes, so a second caller asking the same question —
 * a re-render, a double tap, two tabs — waits on the first instead of
 * spending another slot.
 */
const inFlightQuotes = new Map<string, Promise<RelayCallResult>>();

const postRelayQuote = (
  apiKey: string | null,
  payload: Record<string, unknown>
): Promise<RelayCallResult> => {
  const key = JSON.stringify(payload);
  const shared = inFlightQuotes.get(key);

  if (shared) {
    return shared;
  }

  const pending = (async (): Promise<RelayCallResult> => {
    for (let attempt = 1; ; attempt++) {
      const result = await callRelay(apiKey, RELAY_QUOTE_URL, {
        body: key,
        method: "POST"
      });
      const isRetryable =
        result.status === 0 || result.status === 429 || result.status >= 500;

      if (result.ok || !isRetryable || attempt >= RELAY_MAX_ATTEMPTS) {
        return { body: result.body, ok: result.ok, status: result.status };
      }

      await sleep(result.retryAfterMs ?? backoffDelayMs(attempt));
    }
  })().finally(() => {
    inFlightQuotes.delete(key);
  });

  inFlightQuotes.set(key, pending);

  return pending;
};

const readSlippageBps = (value: unknown): number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value > 0 &&
  value <= MAX_SLIPPAGE_BPS
    ? value
    : DEFAULT_SLIPPAGE_BPS;

const readGasTopUp = (
  value: unknown
): { amount: string; usd: number } | null => {
  const topUp = asRecord(value);
  const amount = normalizeAmount(topUp?.amount);
  const usd = readRelayUsd(topUp?.amountUsd);

  return amount && usd !== null ? { amount, usd } : null;
};

const handleQuote = async (
  apiKey: string | null,
  body: RelayBridgeRequest
): Promise<Response> => {
  const user = normalizeAddress(body.user);
  const recipient = normalizeAddress(body.recipient) ?? user;
  const originCurrency = normalizeAddress(body.originCurrency);
  const destinationCurrency = normalizeAddress(body.destinationCurrency);
  const wantedOut = normalizeAmount(body.wantedOut);
  const amount = wantedOut ?? normalizeAmount(body.amount);
  const topUpAmount = normalizeAmount(body.topupGasAmount);
  const originChainId = normalizeChainId(body.originChainId);
  const destinationChainId = normalizeChainId(body.destinationChainId);

  if (
    !(
      user &&
      recipient &&
      originCurrency &&
      destinationCurrency &&
      amount &&
      originChainId &&
      destinationChainId
    )
  ) {
    return jsonResponse(400, { message: "Invalid quote request" });
  }

  if (!apiKey) {
    console.error("Relay bridge: RELAY_API_KEY is not set");
    return jsonResponse(503, { message: "Relay is not configured" });
  }

  const {
    body: result,
    ok,
    status
  } = await postRelayQuote(apiKey, {
    amount,
    destinationChainId,
    destinationCurrency,
    // Relay finds the money by the order's number in its vault's contract, so
    // Hey's builder code behind the calldata does not hide the deposit from it.
    explicitDeposit: true,
    originChainId,
    originCurrency,
    recipient,
    slippageTolerance: String(readSlippageBps(body.slippageBps)),
    ...(topUpAmount && BigInt(topUpAmount) <= MAX_TOPUP_AMOUNT
      ? { topupGas: true, topupGasAmount: topUpAmount }
      : {}),
    tradeType: wantedOut ? "EXACT_OUTPUT" : "EXACT_INPUT",
    user
  });

  if (!ok) {
    const error = asRecord(result);

    if (isRelayKeyRefused(status)) {
      console.error("Relay bridge: RELAY_API_KEY was not accepted");
    }

    if (isRelayRefusal(status)) {
      return jsonResponse(200, {
        message:
          typeof error?.message === "string" ? error.message : "No route",
        quote: null
      });
    }

    return jsonResponse(upstreamStatus(status), {
      message:
        typeof error?.message === "string" ? error.message : "Quote failed"
    });
  }

  const quoteResponse = asRecord(result);
  const details = asRecord(quoteResponse?.details);
  const currencyOut = asRecord(details?.currencyOut);
  const currencyIn = asRecord(details?.currencyIn);
  const amountOut =
    typeof currencyOut?.amount === "string"
      ? normalizeAmount(currencyOut.amount)
      : null;
  const gasTopUp = readGasTopUp(details?.currencyGasTopup);
  const requestId =
    typeof quoteResponse?.requestId === "string"
      ? quoteResponse.requestId
      : null;
  const steps = readRelaySteps(quoteResponse?.steps, MAX_STEPS);

  if (!(amountOut && requestId && steps)) {
    return jsonResponse(200, { quote: null });
  }

  return jsonResponse(200, {
    quote: {
      amountIn: wantedOut ? normalizeAmount(currencyIn?.amount) : null,
      amountInUsd: readRelayUsd(currencyIn?.amountUsd),
      amountOut,
      amountOutUsd: readRelayUsd(currencyOut?.amountUsd),
      feeUsd: readRelayFeeUsd(quoteResponse?.fees, gasTopUp?.usd ?? 0),
      gasTopUp,
      gasUsd: readRelayUsd(asRecord(quoteResponse?.originGas)?.amountUsd),
      minimumOut: normalizeAmount(currencyOut?.minimumAmount),
      originChainId,
      requestId,
      steps,
      timeEstimateSeconds:
        typeof details?.timeEstimate === "number" ? details.timeEstimate : null
    }
  });
};

/**
 * Only `success` and `refund` are final. A failed fill is tried again or paid
 * back, so it is still on its way until Relay says that no refund will follow.
 */
const mapRelayState = (payload: Record<string, unknown> | null): string => {
  switch (payload?.status) {
    case "success":
      return "DONE";
    case "refund":
      return "REFUNDED";
    case "failure":
      return typeof payload.refundFailReason === "string" &&
        payload.refundFailReason !== "N/A"
        ? "FAILED"
        : "PENDING";
    default:
      return "PENDING";
  }
};

const handleStatus = async (
  apiKey: string | null,
  body: RelayBridgeRequest
): Promise<Response> => {
  const requestId =
    typeof body.requestId === "string" &&
    REQUEST_ID_PATTERN.test(body.requestId.trim())
      ? body.requestId.trim()
      : null;

  if (!requestId) {
    return jsonResponse(400, { message: "Invalid status request" });
  }

  const params = new URLSearchParams({ requestId });
  const {
    body: result,
    ok,
    status
  } = await callRelay(apiKey, `${RELAY_STATUS_URL}?${params.toString()}`, {
    method: "GET"
  });

  if (!ok) {
    if (status === 404) {
      return jsonResponse(200, {
        status: { fillTxHash: null, requestId, state: "PENDING" }
      });
    }

    return jsonResponse(upstreamStatus(status), { message: "Status failed" });
  }

  const payload = asRecord(result);
  const hashes = Array.isArray(payload?.txHashes) ? payload.txHashes : [];
  const fillTxHash = [...hashes]
    .reverse()
    .find(
      (item) => typeof item === "string" && /^0x[a-fA-F0-9]{64}$/.test(item)
    );

  return jsonResponse(200, {
    status: {
      fillTxHash: typeof fillTxHash === "string" ? fillTxHash : null,
      requestId,
      state: mapRelayState(payload)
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

  let body: RelayBridgeRequest;

  try {
    body = (await request.json()) as RelayBridgeRequest;
  } catch {
    return jsonResponse(400, { message: "Invalid JSON body" });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = JSON.parse(
    Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"
  )["mysecret"];

  if (supabaseUrl && serviceRoleKey) {
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const allowed = await consumeEdgeRateLimit(
      supabase,
      `relay-bridge:${await hashRateLimitKeyPart(clientIpFromRequest(request))}`,
      RATE_LIMIT,
      RATE_WINDOW_SECONDS
    );

    if (!allowed) {
      return rateLimitedJsonResponse(corsHeaders, RATE_WINDOW_SECONDS);
    }
  }

  const apiKey = Deno.env.get("RELAY_API_KEY")?.trim() || null;

  try {
    if (body.action === "quote") {
      return await handleQuote(apiKey, body);
    }

    if (body.action === "status") {
      return await handleStatus(apiKey, body);
    }

    return jsonResponse(400, { message: "Invalid action" });
  } catch (error) {
    console.error("Relay bridge proxy error:", error);
    return jsonResponse(502, { message: "Relay request failed" });
  }
});
