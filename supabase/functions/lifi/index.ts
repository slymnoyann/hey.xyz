import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  clientIpFromRequest,
  consumeEdgeRateLimit,
  hashRateLimitKeyPart,
  rateLimitedJsonResponse
} from "../_shared/edgeRateLimit.ts";

/**
 * Server-side proxy for the LI.FI routing API.
 *
 * The API key is a shared credential and must never reach a client bundle.
 * Callers can ask for chains, tokens, one token by its address, one executable
 * quote, or a transfer status. The integrator id is pinned here.
 */
const LIFI_API_BASE_URL = "https://li.quest/v1";
const LIFI_TIMEOUT_MS = 20_000;
const RATE_LIMIT = 60;
const RATE_WINDOW_SECONDS = 60;
const CHAIN_CACHE_MS = 60 * 60 * 1000;
const PINNED_SLIPPAGE = "0.005";
const PINNED_INTEGRATOR = "hey";
const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const UINT_PATTERN = /^[0-9]{1,78}$/;
const HEX_DATA_PATTERN = /^0x[a-fA-F0-9]*$/;
const TX_HASH_PATTERN = /^0x[a-fA-F0-9]{64}$/;
const HIDDEN_CHAIN_IDS = new Set([2741, 81457]);
/** LI.FI's own keys for bridges, "relaydepository". */
const TOOL_KEY_PATTERN = /^[A-Za-z0-9]{1,40}$/;
const MAX_DENIED_BRIDGES = 8;
/** LI.FI's names for what its checks say, and nothing else it might add. */
const TRUST_LEVELS = new Set(["flagged", "unverified", "verified"]);

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "accept, authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

interface LifiProxyRequest {
  action?: unknown;
  /** One token to look up on `chain`. */
  address?: unknown;
  bridge?: unknown;
  chain?: unknown;
  chains?: unknown;
  /** Bridges to leave out: the caller has their price from elsewhere. */
  denyBridges?: unknown;
  fromAddress?: unknown;
  fromAmount?: unknown;
  /** The part of `fromAmount` that becomes the other chain's native coin. */
  fromAmountForGas?: unknown;
  fromChain?: unknown;
  fromToken?: unknown;
  /** Optional: only the first N tokens, the network's own coin and the most traded. */
  limit?: unknown;
  order?: unknown;
  slippage?: unknown;
  toAddress?: unknown;
  toChain?: unknown;
  toToken?: unknown;
  txHash?: unknown;
}

interface LifiChainCache {
  fetchedAt: number;
  ids: Set<number>;
}

let chainCache: LifiChainCache | null = null;

/**
 * Slim token lists per chain, kept while the isolate is warm. LI.FI's list for
 * Ethereum alone is ~7,000 tokens; asking upstream on every balance scan made
 * the bridge wait one to two seconds per chain before it could read anything.
 */
const TOKEN_CACHE_MS = 10 * 60 * 1000;
const tokenCache = new Map<
  number,
  { fetchedAt: number; tokens: Record<string, unknown>[] }
>();

/** Bounds for `limit`: the bridge's list of tokens asks for 250. */
const TOKEN_LIMIT_MAX = 500;

const NATIVE_TOKEN_ADDRESSES = new Set([
  "0x0000000000000000000000000000000000000000",
  "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee"
]);

/**
 * The network's own coin, then what is traded most, which is the order LI.FI
 * sends them in. The browser asks LI.FI for the same list itself and only comes
 * here where it cannot reach it, so both must begin alike.
 */
const firstTokens = (
  tokens: Record<string, unknown>[],
  limit: number
): Record<string, unknown>[] => {
  const isNative = ({ address }: Record<string, unknown>): boolean =>
    NATIVE_TOKEN_ADDRESSES.has(String(address).toLowerCase());

  return [
    ...tokens.filter(isNative),
    ...tokens.filter((token) => !isNative(token))
  ].slice(0, limit);
};

const readTokenLimit = (value: unknown): number | null | "invalid" => {
  if (value === undefined || value === null) {
    return null;
  }

  return typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= TOKEN_LIMIT_MAX
    ? value
    : "invalid";
};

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

  return EVM_ADDRESS_PATTERN.test(trimmed) ? trimmed : null;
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

const decimalFromQuantity = (value: unknown): string | null => {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return String(value);
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  if (UINT_PATTERN.test(trimmed)) {
    return trimmed;
  }

  if (/^0x[a-fA-F0-9]+$/.test(trimmed)) {
    return BigInt(trimmed).toString();
  }

  return null;
};

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

const upstreamStatus = (status: number): number =>
  status === 429 || status >= 500 ? status : 502;

const lifiHeaders = (apiKey: string | null): Record<string, string> => {
  const headers: Record<string, string> = { Accept: "application/json" };

  if (apiKey) {
    headers["x-lifi-api-key"] = apiKey;
  }

  return headers;
};

const fetchLifi = async (
  apiKey: string | null,
  path: string
): Promise<{ body: unknown; ok: boolean; status: number }> => {
  const response = await fetch(`${LIFI_API_BASE_URL}${path}`, {
    headers: lifiHeaders(apiKey),
    method: "GET",
    signal: AbortSignal.timeout(LIFI_TIMEOUT_MS)
  });
  const text = await response.text().catch(() => "");
  let body: unknown = null;

  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }

  if (!response.ok) {
    console.error("LI.FI request failed:", response.status, text.slice(0, 500));
  }

  return { body, ok: response.ok, status: response.status };
};

const loadEvmChainIds = async (apiKey: string | null): Promise<Set<number>> => {
  if (chainCache && Date.now() - chainCache.fetchedAt < CHAIN_CACHE_MS) {
    return chainCache.ids;
  }

  const { body, ok } = await fetchLifi(apiKey, "/chains?chainTypes=EVM");
  const payload = asRecord(body);
  const rawChains = Array.isArray(payload?.chains) ? payload.chains : [];
  const ids = new Set<number>();

  if (ok) {
    for (const rawChain of rawChains) {
      const chain = asRecord(rawChain);
      const id = normalizeChainId(chain?.id);

      if (
        id !== null &&
        chain?.chainType === "EVM" &&
        chain.mainnet === true &&
        !HIDDEN_CHAIN_IDS.has(id)
      ) {
        ids.add(id);
      }
    }
  }

  if (ids.size > 0) {
    chainCache = { fetchedAt: Date.now(), ids };
  }

  return ids;
};

const slimToken = (value: unknown): Record<string, unknown> | null => {
  const token = asRecord(value);
  const address = normalizeAddress(token?.address);
  const chainId = normalizeChainId(token?.chainId);
  const decimals =
    typeof token?.decimals === "number" && Number.isInteger(token.decimals)
      ? token.decimals
      : null;

  if (!(token && address && chainId !== null && decimals !== null)) {
    return null;
  }

  const trust = readString(token.verificationStatus);

  return {
    address,
    chainId,
    coinKey: readString(token.coinKey),
    decimals,
    logoURI: readString(token.logoURI),
    name: readString(token.name) ?? "",
    priceUSD: readString(token.priceUSD),
    symbol: readString(token.symbol) ?? "",
    ...(trust && TRUST_LEVELS.has(trust) ? { trust } : {})
  };
};

const slimChain = (value: unknown): Record<string, unknown> | null => {
  const chain = asRecord(value);
  const id = normalizeChainId(chain?.id);

  if (
    !chain ||
    id === null ||
    chain.chainType !== "EVM" ||
    chain.mainnet !== true ||
    HIDDEN_CHAIN_IDS.has(id)
  ) {
    return null;
  }

  const metamask = asRecord(chain.metamask);
  const rpcUrls = Array.isArray(metamask?.rpcUrls)
    ? metamask.rpcUrls.filter((url) => typeof url === "string")
    : [];
  const explorers = Array.isArray(metamask?.blockExplorerUrls)
    ? metamask.blockExplorerUrls.filter((url) => typeof url === "string")
    : [];

  return {
    blockExplorerUrl: typeof explorers[0] === "string" ? explorers[0] : null,
    id,
    key: readString(chain.key) ?? String(id),
    logoURI: readString(chain.logoURI),
    mainnet: chain.mainnet === true,
    name: readString(chain.name) ?? String(id),
    nativeToken: slimToken(chain.nativeToken),
    rpcUrl: typeof rpcUrls[0] === "string" ? rpcUrls[0] : null
  };
};

const handleChains = async (apiKey: string | null): Promise<Response> => {
  const { body, ok, status } = await fetchLifi(
    apiKey,
    "/chains?chainTypes=EVM"
  );

  if (!ok) {
    return jsonResponse(upstreamStatus(status), { message: "Chains failed" });
  }

  const payload = asRecord(body);
  const rawChains = Array.isArray(payload?.chains) ? payload.chains : [];
  const chains = rawChains
    .map((chain) => slimChain(chain))
    .filter((chain): chain is Record<string, unknown> => chain !== null);

  return jsonResponse(200, { chains });
};

const handleTokens = async (
  apiKey: string | null,
  body: LifiProxyRequest
): Promise<Response> => {
  const requested = Array.isArray(body.chains) ? body.chains : null;

  if (!requested || requested.length === 0 || requested.length > 2) {
    return jsonResponse(400, { message: "Invalid token request" });
  }

  const chainIds: number[] = [];

  for (const value of requested) {
    const chainId = normalizeChainId(value);

    if (chainId === null) {
      return jsonResponse(400, { message: "Invalid token request" });
    }

    chainIds.push(chainId);
  }

  const limit = readTokenLimit(body.limit);

  if (limit === "invalid") {
    return jsonResponse(400, { message: "Invalid token request" });
  }

  const allowed = await loadEvmChainIds(apiKey);

  if (allowed.size > 0 && chainIds.some((chainId) => !allowed.has(chainId))) {
    return jsonResponse(400, { message: "Unsupported chain" });
  }

  const now = Date.now();
  const missing = chainIds.filter((chainId) => {
    const cached = tokenCache.get(chainId);
    return !cached || now - cached.fetchedAt >= TOKEN_CACHE_MS;
  });

  if (missing.length > 0) {
    const {
      body: result,
      ok,
      status
    } = await fetchLifi(
      apiKey,
      `/tokens?chains=${missing.join(",")}&orderBy=volumeUSD24H`
    );

    if (!ok) {
      return jsonResponse(upstreamStatus(status), { message: "Tokens failed" });
    }

    const rawTokens = asRecord(asRecord(result)?.tokens);

    for (const chainId of missing) {
      const list = rawTokens?.[String(chainId)];
      tokenCache.set(chainId, {
        fetchedAt: now,
        tokens: Array.isArray(list)
          ? list
              .map((token) => slimToken(token))
              .filter(
                (token): token is Record<string, unknown> => token !== null
              )
          : []
      });
    }
  }

  const tokens: Record<string, Record<string, unknown>[]> = {};

  for (const chainId of chainIds) {
    const list = tokenCache.get(chainId)?.tokens ?? [];
    tokens[String(chainId)] = limit === null ? list : firstTokens(list, limit);
  }

  return jsonResponse(200, { tokens });
};

/** One token by its address: LI.FI reads the contract of any it does not list. */
const handleToken = async (
  apiKey: string | null,
  body: LifiProxyRequest
): Promise<Response> => {
  const chainId = normalizeChainId(body.chain);
  const address = normalizeAddress(body.address);

  if (!(chainId && address)) {
    return jsonResponse(400, { message: "Invalid token request" });
  }

  const allowed = await loadEvmChainIds(apiKey);

  if (allowed.size > 0 && !allowed.has(chainId)) {
    return jsonResponse(400, { message: "Unsupported chain" });
  }

  const params = new URLSearchParams({
    chain: String(chainId),
    token: address
  });
  const {
    body: result,
    ok,
    status
  } = await fetchLifi(apiKey, `/token?${params.toString()}`);

  // An address that is no token is an answer, not a failure.
  if (!ok && !(status >= 400 && status < 500 && status !== 429)) {
    return jsonResponse(upstreamStatus(status), { message: "Token failed" });
  }

  const token = ok ? slimToken(result) : null;

  return jsonResponse(200, {
    token: token?.symbol && token.chainId === chainId ? token : null
  });
};

const readDeniedBridges = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .filter(
          (key): key is string =>
            typeof key === "string" && TOOL_KEY_PATTERN.test(key)
        )
        .slice(0, MAX_DENIED_BRIDGES)
    : [];

/**
 * What of the money goes into the other chain's native coin, in dollars: LI.FI
 * takes it off through a step of its own on the way.
 */
const readGasTopUpUsd = (
  steps: unknown,
  fromToken: Record<string, unknown>
): number | null => {
  const step = (Array.isArray(steps) ? steps : [])
    .map((item) => asRecord(item))
    .find((item) => item?.type === "protocol" && item.tool === "gasZip");
  const estimate = asRecord(step?.estimate);
  const before = decimalFromQuantity(estimate?.fromAmount);
  const after = decimalFromQuantity(estimate?.toAmount);
  const price = Number(fromToken.priceUSD);

  if (!(before && after && Number.isFinite(price) && price > 0)) {
    return null;
  }

  const units =
    Number(BigInt(before) - BigInt(after)) / 10 ** Number(fromToken.decimals);

  return units > 0 ? units * price : null;
};

const slimCosts = (
  value: unknown
): { amountUSD: string | null; name: string }[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.slice(0, 8).flatMap((item) => {
    const cost = asRecord(item);
    const name = readString(cost?.name);

    if (!name) {
      return [];
    }

    return [{ amountUSD: readString(cost?.amountUSD), name }];
  });
};

const handleQuote = async (
  apiKey: string | null,
  body: LifiProxyRequest
): Promise<Response> => {
  const fromChain = normalizeChainId(body.fromChain);
  const toChain = normalizeChainId(body.toChain);
  const fromToken = normalizeAddress(body.fromToken);
  const toToken = normalizeAddress(body.toToken);
  const fromAmount = normalizeAmount(body.fromAmount);
  const fromAddress = normalizeAddress(body.fromAddress);

  if (
    !(fromChain && toChain && fromToken && toToken && fromAmount && fromAddress)
  ) {
    return jsonResponse(400, { message: "Invalid quote request" });
  }

  const allowed = await loadEvmChainIds(apiKey);

  if (allowed.size > 0 && !(allowed.has(fromChain) && allowed.has(toChain))) {
    return jsonResponse(400, { message: "Unsupported chain" });
  }

  const requestedSlippage =
    typeof body.slippage === "number"
      ? body.slippage
      : typeof body.slippage === "string"
        ? Number(body.slippage)
        : Number.NaN;
  const slippage =
    Number.isFinite(requestedSlippage) &&
    requestedSlippage >= 0.0001 &&
    requestedSlippage <= 0.5
      ? String(requestedSlippage)
      : PINNED_SLIPPAGE;
  const order = body.order === "FASTEST" ? "FASTEST" : "CHEAPEST";
  const toAddress = normalizeAddress(body.toAddress);
  const gasAmount = normalizeAmount(body.fromAmountForGas);
  const params = new URLSearchParams({
    fromAddress,
    fromAmount,
    fromChain: String(fromChain),
    fromToken,
    integrator: PINNED_INTEGRATOR,
    order,
    slippage,
    toChain: String(toChain),
    toToken
  });

  if (toAddress) {
    params.set("toAddress", toAddress);
  }

  if (gasAmount && BigInt(gasAmount) < BigInt(fromAmount)) {
    params.set("fromAmountForGas", gasAmount);
  }

  for (const bridge of readDeniedBridges(body.denyBridges)) {
    params.append("denyBridges", bridge);
  }

  const {
    body: result,
    ok,
    status
  } = await fetchLifi(apiKey, `/quote?${params.toString()}`);

  if (!ok) {
    const error = asRecord(result);
    const message =
      typeof error?.message === "string" ? error.message : "No route";

    if (status >= 400 && status < 500) {
      return jsonResponse(200, { message, quote: null });
    }

    return jsonResponse(upstreamStatus(status), { message });
  }

  const quote = asRecord(result);
  const action = asRecord(quote?.action);
  const estimate = asRecord(quote?.estimate);
  const transactionRequest = asRecord(quote?.transactionRequest);
  const toolDetails = asRecord(quote?.toolDetails);
  const fromTokenSlim = slimToken(action?.fromToken);
  const toTokenSlim = slimToken(action?.toToken);
  const requestChainId = normalizeChainId(transactionRequest?.chainId);
  const to = normalizeAddress(transactionRequest?.to);
  const data = readString(transactionRequest?.data);
  const value = decimalFromQuantity(transactionRequest?.value) ?? "0";

  if (
    !(
      quote &&
      fromTokenSlim &&
      toTokenSlim &&
      requestChainId === fromChain &&
      to &&
      data &&
      HEX_DATA_PATTERN.test(data)
    )
  ) {
    return jsonResponse(200, { message: "No route", quote: null });
  }

  return jsonResponse(200, {
    quote: {
      approvalAddress: normalizeAddress(estimate?.approvalAddress),
      executionDuration:
        typeof estimate?.executionDuration === "number"
          ? estimate.executionDuration
          : null,
      feeCosts: slimCosts(estimate?.feeCosts),
      fromAmount,
      fromAmountUSD: readString(estimate?.fromAmountUSD),
      fromChainId: fromChain,
      fromToken: fromTokenSlim,
      gasCosts: slimCosts(estimate?.gasCosts),
      gasTopUpUsd: gasAmount
        ? readGasTopUpUsd(quote.includedSteps, fromTokenSlim)
        : null,
      id: readString(quote.id),
      quotedAt: Date.now(),
      toAmount: readString(estimate?.toAmount),
      toAmountMin: readString(estimate?.toAmountMin),
      toAmountUSD: readString(estimate?.toAmountUSD),
      toChainId: toChain,
      tool: readString(quote.tool),
      toolLogoURI: readString(toolDetails?.logoURI),
      toolName: readString(toolDetails?.name) ?? readString(quote.tool),
      toToken: toTokenSlim,
      transactionRequest: {
        chainId: requestChainId,
        data,
        gasLimit: decimalFromQuantity(transactionRequest?.gasLimit),
        to,
        value
      }
    }
  });
};

const handleStatus = async (
  apiKey: string | null,
  body: LifiProxyRequest
): Promise<Response> => {
  const txHash =
    typeof body.txHash === "string" && TX_HASH_PATTERN.test(body.txHash.trim())
      ? body.txHash.trim()
      : null;

  if (!txHash) {
    return jsonResponse(400, { message: "Invalid status request" });
  }

  const fromChain = normalizeChainId(body.fromChain);
  const toChain = normalizeChainId(body.toChain);
  const bridge = readString(body.bridge);
  const params = new URLSearchParams({ txHash });

  if (fromChain) {
    params.set("fromChain", String(fromChain));
  }

  if (toChain) {
    params.set("toChain", String(toChain));
  }

  if (bridge) {
    params.set("bridge", bridge);
  }

  const {
    body: result,
    ok,
    status
  } = await fetchLifi(apiKey, `/status?${params.toString()}`);
  const payload = asRecord(result);

  if (!ok) {
    if (status === 404) {
      return jsonResponse(200, {
        status: {
          lifiExplorerLink: null,
          receivingTxLink: null,
          sendingTxLink: null,
          status: "NOT_FOUND",
          substatus: null
        }
      });
    }

    return jsonResponse(upstreamStatus(status), { message: "Status failed" });
  }

  const sending = asRecord(payload?.sending);
  const receiving = asRecord(payload?.receiving);

  return jsonResponse(200, {
    status: {
      lifiExplorerLink: readString(payload?.lifiExplorerLink),
      receivingTxLink: readString(receiving?.txLink),
      sendingTxLink: readString(sending?.txLink),
      status: readString(payload?.status) ?? "PENDING",
      substatus: readString(payload?.substatus)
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

  let body: LifiProxyRequest;

  try {
    body = (await request.json()) as LifiProxyRequest;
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
      `lifi:${await hashRateLimitKeyPart(clientIpFromRequest(request))}`,
      RATE_LIMIT,
      RATE_WINDOW_SECONDS
    );

    if (!allowed) {
      return rateLimitedJsonResponse(corsHeaders, RATE_WINDOW_SECONDS);
    }
  }

  const apiKey = Deno.env.get("LIFI_API_KEY")?.trim() ?? null;

  try {
    if (body.action === "chains") {
      return await handleChains(apiKey);
    }

    if (body.action === "tokens") {
      return await handleTokens(apiKey, body);
    }

    if (body.action === "token") {
      return await handleToken(apiKey, body);
    }

    if (body.action === "quote") {
      return await handleQuote(apiKey, body);
    }

    if (body.action === "status") {
      return await handleStatus(apiKey, body);
    }

    return jsonResponse(400, { message: "Invalid action" });
  } catch (error) {
    console.error("LI.FI proxy error:", error);
    return jsonResponse(502, { message: "LI.FI request failed" });
  }
});
