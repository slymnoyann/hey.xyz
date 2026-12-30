import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  clientIpFromRequest,
  consumeEdgeRateLimit,
  hashRateLimitKeyPart,
  rateLimitedJsonResponse
} from "../_shared/edgeRateLimit.ts";

/**
 * Server-side proxy for the Gas.zip refuel API.
 *
 * Gas.zip is only used for native gas transfers, so the client never needs a
 * raw upstream response. This proxy pins the deposit allowlist, validates every
 * parameter and rate limits per IP.
 */
const GASZIP_API_BASE_URL = "https://backend.gas.zip/v2";
const GASZIP_TIMEOUT_MS = 20_000;
const RATE_LIMIT = 60;
const RATE_WINDOW_SECONDS = 60;
const CHAIN_CACHE_MS = 60 * 60 * 1000;
const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const UINT_PATTERN = /^[0-9]{1,78}$/;
const TX_HASH_PATTERN = /^0x[a-fA-F0-9]{64}$/;
const CALLDATA_PATTERN = /^0x[a-fA-F0-9]+$/;
/** Destinations one deposit is split between. */
const MAX_REFUEL_CHAINS = 12;

/**
 * Chains Hey can deposit from ("Inbound: Direct Forwarder"). Must stay in sync
 * with `GASZIP_DEPOSIT_CHAIN_IDS` in `src/helpers/gaszip/chains.ts`; a unit test
 * asserts both lists match.
 */
const SUPPORTED_DEPOSIT_CHAIN_IDS = new Set<number>([
  1, 10, 14, 25, 30, 40, 50, 56, 88, 100, 122, 130, 137, 143, 146, 196, 204,
  232, 252, 324, 480, 747, 988, 999, 1088, 1135, 1329, 1480, 1625, 1672, 1868,
  2020, 2818, 4326, 5000, 5031, 5042, 8453, 9745, 13371, 16661, 33139, 34443,
  42161, 42170, 42220, 42793, 43111, 43114, 57073, 59144, 60808, 80094, 8217,
  98866, 534352, 747474
]);

/**
 * Chains Hey can deliver to ("Outbound: Mainnet"). Lens (232) is both a deposit
 * and a destination chain. `GASZIP_OUTBOUND_CHAIN_IDS` in
 * `src/helpers/gaszip/chains.ts` is the client mirror and is test-locked to it.
 */
const SUPPORTED_OUTBOUND_CHAIN_IDS = new Set<number>([
  1, 10, 14, 25, 30, 40, 50, 56, 88, 100, 122, 130, 137, 143, 146, 196, 204,
  232, 252, 324, 480, 747, 988, 999, 1088, 1135, 1329, 1480, 1625, 1672, 1776,
  1868, 2020, 2818, 4217, 4326, 4663, 5000, 5031, 5042, 8453, 9745, 13371,
  16661, 33139, 34443, 42161, 42170, 42220, 42793, 43111, 43114, 57073, 59144,
  60808, 80094, 8217, 98866, 534352, 747474
]);

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "accept, authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

interface GasZipProxyRequest {
  action?: unknown;
  depositChain?: unknown;
  depositWei?: unknown;
  from?: unknown;
  outboundChain?: unknown;
  /** Several destinations of one deposit, which is split evenly between them. */
  outboundChains?: unknown;
  to?: unknown;
  txHash?: unknown;
}

let chainCache: {
  chains: Record<string, unknown>[];
  fetchedAt: number;
} | null = null;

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

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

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

const normalizeAddress = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return EVM_ADDRESS_PATTERN.test(trimmed) ? trimmed : null;
};

const normalizeWei = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  if (!(UINT_PATTERN.test(trimmed) && BigInt(trimmed) > 0n)) {
    return null;
  }

  return trimmed;
};

const decimalFromQuantity = (value: unknown): string | null => {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return String(value);
  }

  if (typeof value === "string" && UINT_PATTERN.test(value.trim())) {
    return value.trim();
  }

  return null;
};

const upstreamStatus = (status: number): number =>
  status === 429 || status >= 500 ? status : 502;

const fetchGasZip = async (
  path: string
): Promise<{ body: unknown; ok: boolean; status: number }> => {
  const response = await fetch(`${GASZIP_API_BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
    method: "GET",
    signal: AbortSignal.timeout(GASZIP_TIMEOUT_MS)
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
      "Gas.zip request failed:",
      response.status,
      text.slice(0, 500)
    );
  }

  return { body, ok: response.ok, status: response.status };
};

const slimChain = (value: unknown): Record<string, unknown> | null => {
  const chain = asRecord(value);
  const chainId = normalizeChainId(chain?.chain);
  const short = normalizeChainId(chain?.short);

  if (!(chain && chainId !== null && short !== null)) {
    return null;
  }

  const price =
    typeof chain.price === "number" && Number.isFinite(chain.price)
      ? chain.price
      : null;

  return {
    chainId,
    name: readString(chain.name) ?? String(chainId),
    priceUsd: price,
    short,
    symbol: readString(chain.symbol) ?? ""
  };
};

const handleChains = async (): Promise<Response> => {
  if (chainCache && Date.now() - chainCache.fetchedAt < CHAIN_CACHE_MS) {
    return jsonResponse(200, { chains: chainCache.chains });
  }

  const { body, ok, status } = await fetchGasZip("/chains");

  if (!ok) {
    return jsonResponse(upstreamStatus(status), { message: "Chains failed" });
  }

  const payload = asRecord(body);
  const rawChains = Array.isArray(payload?.chains) ? payload.chains : [];
  const chains = rawChains
    .map((chain) => slimChain(chain))
    .filter((chain): chain is Record<string, unknown> => chain !== null);

  chainCache = { chains, fetchedAt: Date.now() };

  return jsonResponse(200, { chains });
};

const handleQuote = async (body: GasZipProxyRequest): Promise<Response> => {
  const depositChain = normalizeChainId(body.depositChain);
  const depositWei = normalizeWei(body.depositWei);
  const outboundChain = normalizeChainId(body.outboundChain);
  const to = normalizeAddress(body.to);
  const from = normalizeAddress(body.from);

  if (!(depositChain && depositWei && outboundChain && to && from)) {
    return jsonResponse(400, { message: "Invalid quote request" });
  }

  if (!SUPPORTED_DEPOSIT_CHAIN_IDS.has(depositChain)) {
    return jsonResponse(400, { message: "Unsupported deposit chain" });
  }

  if (!SUPPORTED_OUTBOUND_CHAIN_IDS.has(outboundChain)) {
    return jsonResponse(400, { message: "Unsupported outbound chain" });
  }

  const params = new URLSearchParams({ from, to });
  const path = `/quotes/${depositChain}/${depositWei}/${outboundChain}?${params.toString()}`;
  const { body: result, ok, status } = await fetchGasZip(path);
  const payload = asRecord(result);

  if (!ok) {
    const message =
      readString(payload?.error) ??
      readString(payload?.message) ??
      "No route for this amount";

    if (status >= 400 && status < 500) {
      return jsonResponse(200, { message, quote: null });
    }

    return jsonResponse(upstreamStatus(status), { message });
  }

  const calldata = readString(payload?.calldata);
  const quotes = Array.isArray(payload?.quotes) ? payload.quotes : [];
  const match = quotes
    .map((item) => asRecord(item))
    .find((item) => normalizeChainId(item?.chain) === outboundChain);

  if (!(calldata && match)) {
    return jsonResponse(200, {
      message: readString(payload?.error) ?? "No route for this amount",
      quote: null
    });
  }

  const expected = decimalFromQuantity(match.expected);

  if (!expected) {
    return jsonResponse(200, {
      message: "No route for this amount",
      quote: null
    });
  }

  return jsonResponse(200, {
    quote: {
      calldata,
      chain: outboundChain,
      expected,
      expires:
        typeof payload?.expires === "number" ? payload.expires : undefined,
      gas: decimalFromQuantity(match.gas),
      speed: typeof match.speed === "number" ? match.speed : null,
      usd: typeof match.usd === "number" ? match.usd : null
    }
  });
};

/**
 * One deposit for several chains. Gas.zip answers for each of them, but gives no
 * calldata as soon as one cannot be served; those are named, so the caller can
 * ask again without them.
 */
const handleRefuel = async (body: GasZipProxyRequest): Promise<Response> => {
  const depositChain = normalizeChainId(body.depositChain);
  const depositWei = normalizeWei(body.depositWei);
  const to = normalizeAddress(body.to);
  const from = normalizeAddress(body.from);
  const wanted = Array.isArray(body.outboundChains) ? body.outboundChains : [];
  const outboundChains = [
    ...new Set(wanted.map((value) => normalizeChainId(value)))
  ];

  if (
    !(depositChain && depositWei && to && from) ||
    outboundChains.length === 0 ||
    outboundChains.length > MAX_REFUEL_CHAINS ||
    outboundChains.length !== wanted.length
  ) {
    return jsonResponse(400, { message: "Invalid quote request" });
  }

  if (!SUPPORTED_DEPOSIT_CHAIN_IDS.has(depositChain)) {
    return jsonResponse(400, { message: "Unsupported deposit chain" });
  }

  if (
    outboundChains.some(
      (chain) =>
        chain === null ||
        chain === depositChain ||
        !SUPPORTED_OUTBOUND_CHAIN_IDS.has(chain)
    )
  ) {
    return jsonResponse(400, { message: "Unsupported outbound chain" });
  }

  const params = new URLSearchParams({ from, to });
  const path = `/quotes/${depositChain}/${depositWei}/${outboundChains.join(",")}?${params.toString()}`;
  const { body: result, status } = await fetchGasZip(path);
  const payload = asRecord(result);
  const quotes = Array.isArray(payload?.quotes)
    ? payload.quotes.map((item) => asRecord(item))
    : [];
  const legs = outboundChains.map((chain) => {
    const match = quotes.find(
      (item) => normalizeChainId(item?.chain) === chain
    );
    const expected = match?.error ? null : decimalFromQuantity(match?.expected);

    return {
      chain,
      expected,
      speed: typeof match?.speed === "number" ? match.speed : null,
      usd: typeof match?.usd === "number" ? match.usd : null
    };
  });
  const failed = legs.flatMap(({ chain, expected }) =>
    expected === null ? [chain] : []
  );
  const calldata = readString(payload?.calldata);

  // A refusal that names its chains is an answer; anything else is a failure.
  if (quotes.length === 0 && (status === 429 || status >= 500)) {
    return jsonResponse(upstreamStatus(status), { message: "Quote failed" });
  }

  if (!(calldata && CALLDATA_PATTERN.test(calldata)) || failed.length > 0) {
    return jsonResponse(200, { failed, quote: null });
  }

  return jsonResponse(200, {
    failed,
    quote: {
      calldata,
      expires:
        typeof payload?.expires === "number" ? payload.expires : undefined,
      legs
    }
  });
};

const slimDeposit = (value: unknown): Record<string, unknown> | null => {
  const deposit = asRecord(value);
  const chain = normalizeChainId(deposit?.chain);
  const hash = readString(deposit?.hash);

  if (!(deposit && chain !== null && hash)) {
    return null;
  }

  return {
    block: typeof deposit.block === "number" ? deposit.block : 0,
    chain,
    hash,
    log: typeof deposit.log === "number" ? deposit.log : 0,
    sender: readString(deposit.sender) ?? "",
    shorts: Array.isArray(deposit.shorts)
      ? deposit.shorts.filter((item) => typeof item === "number")
      : [],
    status: readString(deposit.status) ?? "SEEN",
    time: typeof deposit.time === "number" ? deposit.time : 0,
    to: readString(deposit.to) ?? "",
    usd: typeof deposit.usd === "number" ? deposit.usd : 0,
    value: readString(deposit.value) ?? "0"
  };
};

const slimTransaction = (value: unknown): Record<string, unknown> | null => {
  const tx = asRecord(value);
  const chain = normalizeChainId(tx?.chain);
  const hash = readString(tx?.hash);

  if (!(tx && chain !== null && hash)) {
    return null;
  }

  return {
    cancelled: tx.cancelled === true,
    chain,
    hash,
    nonce: typeof tx.nonce === "number" ? tx.nonce : 0,
    refund: tx.refund === true,
    signer: readString(tx.signer) ?? "",
    status: readString(tx.status) ?? "PENDING",
    time: typeof tx.time === "number" ? tx.time : 0,
    to: readString(tx.to) ?? "",
    usd: typeof tx.usd === "number" ? tx.usd : 0,
    value: typeof tx.value === "number" ? tx.value : 0
  };
};

const handleStatus = async (body: GasZipProxyRequest): Promise<Response> => {
  const txHash =
    typeof body.txHash === "string" && TX_HASH_PATTERN.test(body.txHash.trim())
      ? body.txHash.trim()
      : null;

  if (!txHash) {
    return jsonResponse(400, { message: "Invalid status request" });
  }

  const { body: result, ok, status } = await fetchGasZip(`/deposit/${txHash}`);

  if (!ok) {
    if (status === 404) {
      return jsonResponse(200, { status: null });
    }

    return jsonResponse(upstreamStatus(status), { message: "Status failed" });
  }

  const payload = asRecord(result);
  const deposit = slimDeposit(payload?.deposit);
  const txs = Array.isArray(payload?.txs)
    ? payload.txs
        .map((tx) => slimTransaction(tx))
        .filter((tx): tx is Record<string, unknown> => tx !== null)
    : [];

  if (!deposit) {
    return jsonResponse(200, { status: null });
  }

  return jsonResponse(200, { status: { deposit, txs } });
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders, status: 204 });
  }

  if (request.method !== "POST") {
    return jsonResponse(405, { message: "Method not allowed" });
  }

  let body: GasZipProxyRequest;

  try {
    body = (await request.json()) as GasZipProxyRequest;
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
      `gaszip:${await hashRateLimitKeyPart(clientIpFromRequest(request))}`,
      RATE_LIMIT,
      RATE_WINDOW_SECONDS
    );

    if (!allowed) {
      return rateLimitedJsonResponse(corsHeaders, RATE_WINDOW_SECONDS);
    }
  }

  try {
    if (body.action === "chains") {
      return await handleChains();
    }

    if (body.action === "quote") {
      return await handleQuote(body);
    }

    if (body.action === "refuel") {
      return await handleRefuel(body);
    }

    if (body.action === "status") {
      return await handleStatus(body);
    }

    return jsonResponse(400, { message: "Invalid action" });
  } catch (error) {
    console.error("Gas.zip proxy error:", error);
    return jsonResponse(502, { message: "Gas.zip request failed" });
  }
});
