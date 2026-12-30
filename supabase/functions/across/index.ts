import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  clientIpFromRequest,
  consumeEdgeRateLimit,
  hashRateLimitKeyPart,
  rateLimitedJsonResponse
} from "../_shared/edgeRateLimit.ts";

/**
 * Server-side proxy for Across suggested fees and deposit status.
 *
 * The browser only receives the SpokePool address and the deposit arguments.
 * It signs `depositV3` itself. Across has no key, but the proxy still checks
 * every parameter and rate limits per IP.
 */
const ACROSS_API_BASE_URL = "https://app.across.to/api";
const ACROSS_TIMEOUT_MS = 12_000;
const RATE_LIMIT = 60;
const RATE_WINDOW_SECONDS = 60;
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const UINT_PATTERN = /^[0-9]{1,78}$/;
const TX_HASH_PATTERN = /^0x[a-fA-F0-9]{64}$/;

/**
 * Wrapped gas token Across expects when the user deposits the native asset.
 * Chains missing from this map cannot be quoted as native.
 */
const WRAPPED_NATIVE_BY_CHAIN: Record<number, string> = {
  1: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
  10: "0x4200000000000000000000000000000000000006",
  130: "0x4200000000000000000000000000000000000006",
  324: "0x5aea5775959fbc2557cc8789bc1bf90a239d9a91",
  480: "0x4200000000000000000000000000000000000006",
  1868: "0x4200000000000000000000000000000000000006",
  8453: "0x4200000000000000000000000000000000000006",
  34443: "0x4200000000000000000000000000000000000006",
  42161: "0x82af49447d8a07e3bd95bd0d56f35241523fbab1",
  57073: "0x4200000000000000000000000000000000000006",
  59144: "0xe5d7c2a44ffddf6b295a15c148167daaaf5cf34f",
  81457: "0x4300000000000000000000000000000000000004",
  534352: "0x5300000000000000000000000000000000000004"
};

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "accept, authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

interface AcrossRequest {
  action?: unknown;
  amount?: unknown;
  destinationChainId?: unknown;
  isNative?: unknown;
  originChainId?: unknown;
  outputToken?: unknown;
  recipient?: unknown;
  token?: unknown;
  txHash?: unknown;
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

const decimalString = (value: unknown): string | null => {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return String(value);
  }

  if (typeof value === "string" && UINT_PATTERN.test(value.trim())) {
    return value.trim();
  }

  return null;
};

const uint32 = (value: unknown): number | null => {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^[0-9]{1,10}$/.test(value.trim())
        ? Number(value.trim())
        : null;

  if (
    numeric === null ||
    !Number.isInteger(numeric) ||
    numeric < 0 ||
    numeric > 4_294_967_295
  ) {
    return null;
  }

  return numeric;
};

const upstreamStatus = (status: number): number =>
  status === 429 || status >= 500 ? status : 502;

const fetchAcross = async (
  path: string
): Promise<{ body: unknown; ok: boolean; status: number }> => {
  const response = await fetch(`${ACROSS_API_BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
    method: "GET",
    signal: AbortSignal.timeout(ACROSS_TIMEOUT_MS)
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
      "Across request failed:",
      response.status,
      text.slice(0, 500)
    );
  }

  return { body, ok: response.ok, status: response.status };
};

const resolveToken = (
  chainId: number,
  token: string,
  isNative: boolean
): string | null => {
  if (!isNative) {
    return token === ZERO_ADDRESS ? null : token;
  }

  return WRAPPED_NATIVE_BY_CHAIN[chainId] ?? null;
};

const handleQuote = async (body: AcrossRequest): Promise<Response> => {
  const originChainId = normalizeChainId(body.originChainId);
  const destinationChainId = normalizeChainId(body.destinationChainId);
  const amount = normalizeAmount(body.amount);
  const recipient = normalizeAddress(body.recipient);
  const token = normalizeAddress(body.token);
  const outputToken = normalizeAddress(body.outputToken);
  const isNative = body.isNative === true;

  if (
    !(
      originChainId &&
      destinationChainId &&
      amount &&
      recipient &&
      token &&
      outputToken &&
      originChainId !== destinationChainId
    )
  ) {
    return jsonResponse(400, { message: "Invalid quote request" });
  }

  const inputToken = resolveToken(originChainId, token, isNative);
  const destinationToken = resolveToken(
    destinationChainId,
    outputToken,
    isNative
  );

  if (!(inputToken && destinationToken)) {
    return jsonResponse(200, { quote: null });
  }

  const params = new URLSearchParams({
    amount,
    destinationChainId: String(destinationChainId),
    inputToken,
    originChainId: String(originChainId),
    outputToken: destinationToken,
    recipient
  });
  const {
    body: result,
    ok,
    status
  } = await fetchAcross(`/suggested-fees?${params.toString()}`);
  const payload = asRecord(result);

  if (!ok || !payload || payload.isAmountTooLow === true) {
    if (status >= 400 && status < 500) {
      return jsonResponse(200, { quote: null });
    }

    if (!ok) {
      return jsonResponse(upstreamStatus(status), { message: "Quote failed" });
    }

    return jsonResponse(200, { quote: null });
  }

  const outputAmount = decimalString(payload.outputAmount);
  const spokePoolAddress = normalizeAddress(payload.spokePoolAddress);
  const quoteTimestamp = uint32(payload.timestamp);
  const fillDeadline = uint32(payload.fillDeadline);
  const rawExclusivity = uint32(payload.exclusivityDeadline);
  const exclusiveRelayer =
    normalizeAddress(payload.exclusiveRelayer) ?? ZERO_ADDRESS;

  if (
    !(
      outputAmount &&
      spokePoolAddress &&
      quoteTimestamp !== null &&
      fillDeadline !== null &&
      rawExclusivity !== null
    )
  ) {
    return jsonResponse(200, { quote: null });
  }

  const exclusivityDeadline =
    rawExclusivity < 1_000_000_000
      ? Math.min(4_294_967_295, quoteTimestamp + rawExclusivity)
      : rawExclusivity;

  return jsonResponse(200, {
    quote: {
      destinationChainId,
      estimatedFillTimeSec:
        typeof payload.estimatedFillTimeSec === "number"
          ? payload.estimatedFillTimeSec
          : null,
      exclusiveRelayer,
      exclusivityDeadline,
      fillDeadline,
      inputAmount: amount,
      inputToken,
      isNative,
      message: "0x",
      originChainId,
      outputAmount,
      outputToken: destinationToken,
      quoteTimestamp,
      recipient,
      spokePoolAddress
    }
  });
};

const mapAcrossState = (value: unknown): string => {
  const status = typeof value === "string" ? value.toLowerCase() : "";

  if (status === "filled") {
    return "DONE";
  }

  if (status === "expired" || status === "refunded") {
    return "FAILED";
  }

  return "PENDING";
};

const handleStatus = async (body: AcrossRequest): Promise<Response> => {
  const originChainId = normalizeChainId(body.originChainId);
  const txHash =
    typeof body.txHash === "string" && TX_HASH_PATTERN.test(body.txHash.trim())
      ? body.txHash.trim()
      : null;

  if (!(originChainId && txHash)) {
    return jsonResponse(400, { message: "Invalid status request" });
  }

  const params = new URLSearchParams({
    depositTxnRef: txHash,
    originChainId: String(originChainId)
  });
  const {
    body: result,
    ok,
    status
  } = await fetchAcross(`/deposit/status?${params.toString()}`);

  if (!ok) {
    if (status === 404) {
      return jsonResponse(200, {
        status: { fillTxHash: null, state: "PENDING" }
      });
    }

    return jsonResponse(upstreamStatus(status), { message: "Status failed" });
  }

  const payload = asRecord(result);
  const fillTxHash =
    typeof payload?.fillTxnRef === "string" &&
    TX_HASH_PATTERN.test(payload.fillTxnRef)
      ? payload.fillTxnRef
      : null;

  return jsonResponse(200, {
    status: { fillTxHash, state: mapAcrossState(payload?.status) }
  });
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders, status: 204 });
  }

  if (request.method !== "POST") {
    return jsonResponse(405, { message: "Method not allowed" });
  }

  let body: AcrossRequest;

  try {
    body = (await request.json()) as AcrossRequest;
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
      `across:${await hashRateLimitKeyPart(clientIpFromRequest(request))}`,
      RATE_LIMIT,
      RATE_WINDOW_SECONDS
    );

    if (!allowed) {
      return rateLimitedJsonResponse(corsHeaders, RATE_WINDOW_SECONDS);
    }
  }

  try {
    if (body.action === "quote") {
      return await handleQuote(body);
    }

    if (body.action === "status") {
      return await handleStatus(body);
    }

    return jsonResponse(400, { message: "Invalid action" });
  } catch (error) {
    console.error("Across proxy error:", error);
    return jsonResponse(502, { message: "Across request failed" });
  }
});
