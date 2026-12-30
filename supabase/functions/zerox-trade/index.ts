import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  clientIpFromRequest,
  consumeEdgeRateLimit,
  hashRateLimitKeyPart,
  rateLimitedJsonResponse
} from "../_shared/edgeRateLimit.ts";

/**
 * Server-side proxy for the 0x Swap API v2 (AllowanceHolder) on Base.
 *
 * Keeps `ZEROX_API_KEY` off client bundles and pins trades to Base (8453)
 * tokenized stock <-> cash (USDC / ETH) pairs with 0% integrator fee.
 */
const ZEROX_API_BASE_URL = "https://api.0x.org";
const ZEROX_TIMEOUT_MS = 10_000;
const BASE_CHAIN_ID = 8453;
const RATE_LIMIT = 90;
const RATE_WINDOW_SECONDS = 60;
const DEFAULT_SLIPPAGE_BPS = 200;
const NATIVE_ETH_ADDRESS = "0x0000000000000000000000000000000000000000";
const ZEROX_NATIVE_ETH_ADDRESS = "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE";
const BASE_USDC_ADDRESS = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const UINT_PATTERN = /^[0-9]{1,78}$/;
const HEX_UINT_PATTERN = /^0x[a-fA-F0-9]+$/;
const HEX_DATA_PATTERN = /^0x[a-fA-F0-9]+$/;
const B20_STOCK_PREFIX = /^0xb2000000000000000000[a-fA-F0-9]{20}$/;

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "accept, authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

interface ZeroXQuoteRequest {
  amount?: unknown;
  destinationCurrency?: unknown;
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

const parseValueToDecimal = (value: unknown): string | null => {
  if (value === null || value === undefined || value === "") {
    return "0";
  }

  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return String(value);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();

    if (UINT_PATTERN.test(trimmed)) {
      return trimmed;
    }

    if (HEX_UINT_PATTERN.test(trimmed)) {
      return BigInt(trimmed).toString();
    }
  }

  return null;
};

const isStockToken = (address: string): boolean =>
  B20_STOCK_PREFIX.test(address);

const isCashToken = (address: string): boolean =>
  address === BASE_USDC_ADDRESS || address === NATIVE_ETH_ADDRESS;

const toZeroXToken = (address: string): string =>
  address === NATIVE_ETH_ADDRESS ? ZEROX_NATIVE_ETH_ADDRESS : address;

const handleQuote = async (
  apiKey: string,
  body: ZeroXQuoteRequest
): Promise<Response> => {
  const user = normalizeAddress(body.user);
  const originCurrency = normalizeAddress(body.originCurrency);
  const destinationCurrency = normalizeAddress(body.destinationCurrency);
  const amount = normalizeAmount(body.amount);
  const isIndicative = body.indicative === true;

  if (!(user && originCurrency && destinationCurrency && amount)) {
    return jsonResponse(400, { message: "Invalid quote request" });
  }

  const isStockTrade =
    (isStockToken(originCurrency) && isCashToken(destinationCurrency)) ||
    (isCashToken(originCurrency) && isStockToken(destinationCurrency));

  if (!isStockTrade) {
    return jsonResponse(400, { message: "Invalid quote request" });
  }

  const endpoint = isIndicative
    ? "/swap/allowance-holder/price"
    : "/swap/allowance-holder/quote";

  const params = new URLSearchParams({
    buyToken: toZeroXToken(destinationCurrency),
    chainId: String(BASE_CHAIN_ID),
    sellAmount: amount,
    sellToken: toZeroXToken(originCurrency),
    slippageBps: String(DEFAULT_SLIPPAGE_BPS),
    taker: user
  });

  let response: Response;
  try {
    response = await fetch(
      `${ZEROX_API_BASE_URL}${endpoint}?${params.toString()}`,
      {
        headers: {
          "0x-api-key": apiKey,
          "0x-version": "v2",
          Accept: "application/json"
        },
        method: "GET",
        signal: AbortSignal.timeout(ZEROX_TIMEOUT_MS)
      }
    );
  } catch (error) {
    console.error("0x request failed:", error);
    return jsonResponse(502, { message: "0x request failed" });
  }

  const text = await response.text().catch(() => "");
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const err = asRecord(payload);
    const message =
      typeof err?.message === "string" ? err.message : "Quote failed";

    if (
      response.status >= 400 &&
      response.status < 500 &&
      response.status !== 429
    ) {
      return jsonResponse(200, { message, quote: null });
    }

    return jsonResponse(
      response.status === 429 || response.status >= 500 ? response.status : 502,
      { message }
    );
  }

  const data = asRecord(payload);
  const amountOut = normalizeAmount(data?.buyAmount);
  const minimumAmountOut = normalizeAmount(data?.minBuyAmount);

  if (!data || data.liquidityAvailable === false || !amountOut) {
    return jsonResponse(200, { quote: null });
  }

  if (isIndicative) {
    return jsonResponse(200, {
      quote: {
        allowanceTarget: normalizeAddress(data.allowanceTarget),
        amountOut,
        indicative: true,
        minimumAmountOut,
        steps: []
      }
    });
  }

  const tx = asRecord(data.transaction);
  const to = normalizeAddress(tx?.to);
  const callData =
    typeof tx?.data === "string" && HEX_DATA_PATTERN.test(tx.data)
      ? tx.data
      : null;
  const txValue = parseValueToDecimal(tx?.value);

  if (!(to && callData && txValue !== null)) {
    return jsonResponse(200, { quote: null });
  }

  const issues = asRecord(data.issues);
  const allowanceIssue = asRecord(issues?.allowance);
  const allowanceTarget =
    normalizeAddress(allowanceIssue?.spender) ??
    normalizeAddress(data.allowanceTarget);

  return jsonResponse(200, {
    quote: {
      allowanceTarget,
      amountOut,
      minimumAmountOut,
      steps: [
        {
          data: callData,
          id: "swap",
          to,
          value: txValue
        }
      ]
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

  const apiKey = Deno.env.get("ZEROX_API_KEY")?.trim();
  if (!apiKey) {
    return jsonResponse(503, { message: "0x API key not configured" });
  }

  let body: ZeroXQuoteRequest;

  try {
    body = (await request.json()) as ZeroXQuoteRequest;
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
      `zerox-trade:${await hashRateLimitKeyPart(clientIpFromRequest(request))}`,
      RATE_LIMIT,
      RATE_WINDOW_SECONDS
    );

    if (!allowed) {
      return rateLimitedJsonResponse(corsHeaders, RATE_WINDOW_SECONDS);
    }
  }

  try {
    return await handleQuote(apiKey, body);
  } catch (error) {
    console.error("0x trade proxy error:", error);
    return jsonResponse(502, { message: "0x request failed" });
  }
});
