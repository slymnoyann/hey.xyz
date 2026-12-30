import {
  fetchOpenChains,
  fetchOpenToken,
  fetchOpenTokens
} from "@/helpers/lifi/openLists";
import {
  isRecord,
  readLifiChain,
  readLifiToken,
  readLifiTokens,
  readString
} from "@/helpers/lifi/read";
import {
  HIDDEN_LIFI_CHAIN_IDS,
  type LifiChain,
  type LifiQuote,
  type LifiStatus,
  type LifiToken
} from "@/helpers/lifi/types";
import {
  getLifiFunctionUrl,
  getSupabaseConfig
} from "@/helpers/supabase/getSupabaseConfig";

const LIFI_TIMEOUT_MS = 20_000;
const readCosts = (value: unknown): LifiQuote["feeCosts"] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (!isRecord(item)) {
      return [];
    }

    const name = readString(item.name);

    if (!name) {
      return [];
    }

    return [{ amountUSD: readString(item.amountUSD), name }];
  });
};

const readQuote = (value: unknown): LifiQuote | null => {
  if (!isRecord(value) || !isRecord(value.transactionRequest)) {
    return null;
  }

  const fromToken = readLifiToken(value.fromToken);
  const toToken = readLifiToken(value.toToken);
  const transaction = value.transactionRequest;
  const to = readString(transaction.to);
  const data = readString(transaction.data);
  const chainId =
    typeof transaction.chainId === "number" ? transaction.chainId : null;

  if (!(fromToken && toToken && to && data && chainId !== null)) {
    return null;
  }

  return {
    approvalAddress: readString(value.approvalAddress),
    executionDuration:
      typeof value.executionDuration === "number"
        ? value.executionDuration
        : null,
    feeCosts: readCosts(value.feeCosts),
    fromAmount: readString(value.fromAmount) ?? "0",
    fromAmountUSD: readString(value.fromAmountUSD),
    fromChainId:
      typeof value.fromChainId === "number" ? value.fromChainId : chainId,
    fromToken,
    gasCosts: readCosts(value.gasCosts),
    gasTopUpUsd:
      typeof value.gasTopUpUsd === "number" && value.gasTopUpUsd > 0
        ? value.gasTopUpUsd
        : null,
    id: readString(value.id),
    quotedAt: typeof value.quotedAt === "number" ? value.quotedAt : Date.now(),
    toAmount: readString(value.toAmount),
    toAmountMin: readString(value.toAmountMin),
    toAmountUSD: readString(value.toAmountUSD),
    toChainId: typeof value.toChainId === "number" ? value.toChainId : chainId,
    tool: readString(value.tool),
    toolLogoURI: readString(value.toolLogoURI),
    toolName: readString(value.toolName),
    toToken,
    transactionRequest: {
      chainId,
      data,
      gasLimit: readString(transaction.gasLimit),
      to,
      value: readString(transaction.value) ?? "0"
    }
  };
};

const readStatus = (value: unknown): LifiStatus | null => {
  if (!isRecord(value)) {
    return null;
  }

  return {
    lifiExplorerLink: readString(value.lifiExplorerLink),
    receivingTxLink: readString(value.receivingTxLink),
    sendingTxLink: readString(value.sendingTxLink),
    status: readString(value.status) ?? "PENDING",
    substatus: readString(value.substatus)
  };
};

const postLifi = async (
  body: Record<string, unknown>
): Promise<Record<string, unknown> | null> => {
  const functionUrl = getLifiFunctionUrl();
  const config = getSupabaseConfig();

  if (!(functionUrl && config)) {
    return null;
  }

  const response = await fetch(functionUrl, {
    body: JSON.stringify(body),
    headers: {
      Authorization: `Bearer ${config.anonKey}`,
      apikey: config.anonKey,
      "Content-Type": "application/json"
    },
    method: "POST",
    signal: AbortSignal.timeout(LIFI_TIMEOUT_MS)
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!isRecord(payload)) {
    return null;
  }

  if (!response.ok) {
    throw new Error(readString(payload.message) ?? "LI.FI request failed");
  }

  return payload;
};

/**
 * The lists come from LI.FI itself. Our proxy stands in where the browser is not
 * let through to it, by a filter or because it has asked too often.
 */
const openOrProxied = async <Answer>(
  open: () => Promise<Answer>,
  proxied: () => Promise<Answer>
): Promise<Answer> => {
  try {
    return await open();
  } catch {
    return proxied();
  }
};

export const fetchLifiChains = (): Promise<LifiChain[]> =>
  openOrProxied(fetchOpenChains, async () => {
    const payload = await postLifi({ action: "chains" });
    const chains = Array.isArray(payload?.chains) ? payload.chains : [];

    return chains
      .map((chain) => readLifiChain(chain))
      .filter(
        (chain): chain is LifiChain =>
          chain !== null && !HIDDEN_LIFI_CHAIN_IDS.has(chain.id)
      );
  });

/** The first tokens of a network, its most traded ones. */
const fetchTokensOf = (chainId: number, limit: number): Promise<LifiToken[]> =>
  openOrProxied(
    async () =>
      (await fetchOpenTokens({ chainIds: [chainId], limit }))[chainId] ?? [],
    async () => {
      const payload = await postLifi({
        action: "tokens",
        chains: [chainId],
        limit
      });

      return isRecord(payload?.tokens)
        ? readLifiTokens(payload.tokens[String(chainId)])
        : [];
    }
  );

export const fetchLifiTokens = async (
  chainIds: readonly number[],
  /** Of each network. */
  limit: number
): Promise<Record<number, LifiToken[]>> => {
  // One question for each: LI.FI's CDN then has the answer ready more often than
  // it would for every pair of networks.
  const lists = await Promise.all(
    chainIds.map((chainId) => fetchTokensOf(chainId, limit))
  );

  return Object.fromEntries(
    chainIds.map((chainId, index) => [chainId, lists[index]])
  );
};

/** One token by its address, listed or not. Null for an address that is none. */
export const fetchLifiToken = (
  chainId: number,
  address: string
): Promise<LifiToken | null> =>
  openOrProxied(
    () => fetchOpenToken(chainId, address),
    async () =>
      readLifiToken(
        (await postLifi({ action: "token", address, chain: chainId }))?.token
      )
  );

export interface LifiQuoteRequest {
  /** Bridges that are asked directly: LI.FI only adds its fee to them. */
  denyBridges?: string[];
  fromAddress: string;
  fromAmount: string;
  /** How much of `fromAmount` becomes the other network's own coin. */
  fromAmountForGas?: string;
  fromChain: number;
  fromToken: string;
  order?: "CHEAPEST" | "FASTEST";
  slippage?: number;
  toAddress?: string;
  toChain: number;
  toToken: string;
}

export const fetchLifiQuote = async (
  request: LifiQuoteRequest
): Promise<LifiQuote | null> => {
  const payload = await postLifi({ action: "quote", ...request });

  if (!payload) {
    return null;
  }

  return readQuote(payload.quote);
};

export interface LifiStatusRequest {
  bridge?: string | null;
  fromChain?: number;
  toChain?: number;
  txHash: string;
}

export const fetchLifiStatus = async (
  request: LifiStatusRequest
): Promise<LifiStatus | null> => {
  const payload = await postLifi({
    action: "status",
    bridge: request.bridge ?? undefined,
    fromChain: request.fromChain,
    toChain: request.toChain,
    txHash: request.txHash
  });

  return readStatus(payload?.status);
};
