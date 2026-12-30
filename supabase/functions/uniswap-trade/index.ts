import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  clientIpFromRequest,
  consumeEdgeRateLimit,
  hashRateLimitKeyPart,
  rateLimitedJsonResponse
} from "../_shared/edgeRateLimit.ts";

/**
 * Server-side proxy for the Uniswap Trading API on Base.
 *
 * Keeps `UNISWAP_API_KEY` off client bundles and pins trades to Base (8453)
 * tokenized stock <-> cash (USDC / ETH) pairs with 0% integrator fee.
 *
 * Uses `generatePermitAsTransaction: true` so every required approval
 * (ERC-20 -> Permit2, Permit2 -> Universal Router) plus the swap itself comes
 * back as plain on-chain `steps` matching `relay-trade`, which the trade sheet
 * executes through `sendBaseStockTransaction` (appending the Base Builder Code).
 */
const UNISWAP_API_BASE_URL = "https://trade-api.gateway.uniswap.org/v1";
const UNISWAP_TIMEOUT_MS = 10_000;
const BASE_CHAIN_ID = 8453;
const RATE_LIMIT = 90;
const RATE_WINDOW_SECONDS = 60;
const DEFAULT_SLIPPAGE_PERCENT = 2;
const NATIVE_ETH_ADDRESS = "0x0000000000000000000000000000000000000000";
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

interface UniswapQuoteRequest {
  amount?: unknown;
  destinationCurrency?: unknown;
  indicative?: unknown;
  originCurrency?: unknown;
  user?: unknown;
}

interface TradeStep {
  data: string;
  id: string;
  to: string;
  value: string;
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

const readTxStep = (value: unknown, id: string): TradeStep | null => {
  const tx = asRecord(value);

  if (!tx) {
    return null;
  }

  const to = normalizeAddress(tx.to);
  const data =
    typeof tx.data === "string" && HEX_DATA_PATTERN.test(tx.data)
      ? tx.data
      : null;
  const txValue = parseValueToDecimal(tx.value);

  if (
    !(to && data && txValue !== null) ||
    (tx.chainId !== undefined && Number(tx.chainId) !== BASE_CHAIN_ID)
  ) {
    return null;
  }

  return { data, id, to, value: txValue };
};

const postUniswap = async (
  apiKey: string,
  path: string,
  payload: Record<string, unknown>
): Promise<{ body: unknown; ok: boolean; status: number }> => {
  try {
    const response = await fetch(`${UNISWAP_API_BASE_URL}${path}`, {
      body: JSON.stringify(payload),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-api-key": apiKey
      },
      method: "POST",
      signal: AbortSignal.timeout(UNISWAP_TIMEOUT_MS)
    });

    const text = await response.text().catch(() => "");
    let body: unknown = null;

    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    if (!response.ok && (response.status === 429 || response.status >= 500)) {
      console.error(
        `Uniswap ${path} failed:`,
        response.status,
        text.slice(0, 400)
      );
    }

    return { body, ok: response.ok, status: response.status };
  } catch (error) {
    console.error(`Uniswap ${path} request failed:`, error);

    return { body: null, ok: false, status: 0 };
  }
};

const handleQuote = async (
  apiKey: string,
  body: UniswapQuoteRequest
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

  const quotePayload: Record<string, unknown> = {
    amount,
    generatePermitAsTransaction: true,
    protocols: ["V2", "V3", "V4"],
    slippageTolerance: DEFAULT_SLIPPAGE_PERCENT,
    swapper: user,
    tokenIn: originCurrency,
    tokenInChainId: BASE_CHAIN_ID,
    tokenOut: destinationCurrency,
    tokenOutChainId: BASE_CHAIN_ID,
    type: "EXACT_INPUT"
  };

  const needsApprovalCheck =
    !isIndicative && originCurrency !== NATIVE_ETH_ADDRESS;

  const [quoteRes, approvalRes] = await Promise.all([
    postUniswap(apiKey, "/quote", quotePayload),
    needsApprovalCheck
      ? postUniswap(apiKey, "/check_approval", {
          amount,
          chainId: BASE_CHAIN_ID,
          token: originCurrency,
          walletAddress: user
        })
      : Promise.resolve(null)
  ]);

  if (!quoteRes.ok) {
    const err = asRecord(quoteRes.body);
    const errorCode = typeof err?.errorCode === "string" ? err.errorCode : null;
    const message =
      typeof err?.detail === "string"
        ? err.detail
        : typeof err?.message === "string"
          ? err.message
          : "Quote failed";

    if (
      quoteRes.status >= 400 &&
      quoteRes.status < 500 &&
      quoteRes.status !== 429
    ) {
      return jsonResponse(200, {
        error: errorCode,
        message,
        quote: null
      });
    }

    return jsonResponse(
      quoteRes.status === 429 || quoteRes.status >= 500 ? quoteRes.status : 502,
      { error: errorCode, message }
    );
  }

  const quoteBody = asRecord(quoteRes.body);
  const innerQuote = asRecord(quoteBody?.quote);
  const output = asRecord(innerQuote?.output);
  const amountOut = normalizeAmount(output?.amount);
  const minimumAmountOut = normalizeAmount(output?.minimumAmount);

  if (!(innerQuote && amountOut)) {
    return jsonResponse(200, { quote: null });
  }

  const requestId =
    typeof quoteBody?.requestId === "string" ? quoteBody.requestId : null;

  if (isIndicative) {
    return jsonResponse(200, {
      quote: {
        amountOut,
        indicative: true,
        minimumAmountOut,
        requestId,
        steps: []
      }
    });
  }

  const swapRes = await postUniswap(apiKey, "/swap", {
    quote: innerQuote,
    simulateTransaction: false
  });

  if (!swapRes.ok) {
    return jsonResponse(200, { quote: null });
  }

  const swapBody = asRecord(swapRes.body);
  const swapStep = readTxStep(swapBody?.swap, "swap");

  if (!swapStep) {
    return jsonResponse(200, { quote: null });
  }

  const steps: TradeStep[] = [];

  if (needsApprovalCheck) {
    if (!approvalRes?.ok) {
      return jsonResponse(200, { quote: null });
    }

    const approvalBody = asRecord(approvalRes.body);

    if (approvalBody?.cancel) {
      const cancelStep = readTxStep(approvalBody.cancel, "approve-reset");
      if (!cancelStep) {
        return jsonResponse(200, { quote: null });
      }
      steps.push(cancelStep);
    }

    if (approvalBody?.approval) {
      const approveStep = readTxStep(approvalBody.approval, "approve");
      if (!approveStep) {
        return jsonResponse(200, { quote: null });
      }
      steps.push(approveStep);
    }
  }

  if (quoteBody?.permitTransaction) {
    const permitStep = readTxStep(
      quoteBody.permitTransaction,
      "approve-permit2"
    );
    if (!permitStep) {
      return jsonResponse(200, { quote: null });
    }
    steps.push(permitStep);
  }

  steps.push(swapStep);

  return jsonResponse(200, {
    quote: {
      amountOut,
      minimumAmountOut,
      requestId,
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

  const apiKey = Deno.env.get("UNISWAP_API_KEY")?.trim();
  if (!apiKey) {
    return jsonResponse(503, { message: "Uniswap API key not configured" });
  }

  let body: UniswapQuoteRequest;

  try {
    body = (await request.json()) as UniswapQuoteRequest;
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
      `uniswap-trade:${await hashRateLimitKeyPart(clientIpFromRequest(request))}`,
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
    console.error("Uniswap trade proxy error:", error);
    return jsonResponse(502, { message: "Uniswap request failed" });
  }
});
