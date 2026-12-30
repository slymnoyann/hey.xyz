import type {
  RelayBridgeRaw,
  RelayBridgeStatus,
  RelayGasTopUp
} from "@/helpers/relay/types";
import {
  getRelayBridgeFunctionUrl,
  getSupabaseConfig
} from "@/helpers/supabase/getSupabaseConfig";

const RELAY_TIMEOUT_MS = 20_000;
const TX_HASH_PATTERN = /^0x[a-fA-F0-9]{64}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

const readInteger = (value: unknown): number | null =>
  typeof value === "number" && Number.isSafeInteger(value) ? value : null;

const readNumber = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const postRelayBridge = async (
  body: Record<string, unknown>
): Promise<Record<string, unknown> | null> => {
  const functionUrl = getRelayBridgeFunctionUrl();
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
    signal: AbortSignal.timeout(RELAY_TIMEOUT_MS)
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!isRecord(payload)) {
    return null;
  }

  if (!response.ok) {
    throw new Error(readString(payload.message) ?? "Relay request failed");
  }

  return payload;
};

const readStep = (value: unknown): RelayBridgeRaw["steps"][number] | null => {
  if (!isRecord(value)) {
    return null;
  }

  const chainId = readInteger(value.chainId);
  const to = readString(value.to);
  const data = readString(value.data);
  const stepValue = readString(value.value);
  const id = readString(value.id);

  if (
    chainId === null ||
    chainId <= 0 ||
    !to ||
    !/^0x[a-fA-F0-9]{40}$/.test(to) ||
    !data ||
    !/^0x[a-fA-F0-9]*$/.test(data) ||
    !stepValue ||
    !id ||
    !/^[0-9]+$/.test(stepValue)
  ) {
    return null;
  }

  return { chainId, data, id, to, value: stepValue };
};

const readAmount = (value: unknown): string | null => {
  const amount = readString(value);

  return amount && /^[0-9]+$/.test(amount) ? amount : null;
};

const readGasTopUp = (value: unknown): RelayGasTopUp | null => {
  if (!isRecord(value)) {
    return null;
  }

  const amount = readAmount(value.amount);
  const usd = readNumber(value.usd);

  return amount && usd !== null ? { amount, usd } : null;
};

export const quoteFromRelayPayload = (
  payload: unknown,
  receiveDecimals: number
): RelayBridgeRaw | null => {
  if (!isRecord(payload) || !isRecord(payload.quote)) {
    return null;
  }

  const quote = payload.quote;
  const amountOut = readString(quote.amountOut);
  const requestId = readString(quote.requestId);
  const originChainId = readInteger(quote.originChainId);
  const rawSteps = Array.isArray(quote.steps) ? quote.steps : [];

  if (
    !(amountOut && requestId && originChainId && /^[0-9]+$/.test(amountOut))
  ) {
    return null;
  }

  const steps = rawSteps.map((step) => readStep(step));

  if (steps.length === 0 || steps.some((step) => step === null)) {
    return null;
  }

  return {
    amountIn: readAmount(quote.amountIn),
    amountInUsd: readNumber(quote.amountInUsd),
    amountOut,
    amountOutUsd: readNumber(quote.amountOutUsd),
    feeUsd: readNumber(quote.feeUsd),
    gasTopUp: readGasTopUp(quote.gasTopUp),
    gasUsd: readNumber(quote.gasUsd),
    minimumOut: readAmount(quote.minimumOut),
    originChainId,
    quotedAt: Date.now(),
    receiveDecimals,
    requestId,
    steps: steps.filter((step) => step !== null),
    timeEstimateSeconds: readNumber(quote.timeEstimateSeconds)
  };
};

export const statusFromRelayPayload = (
  payload: unknown
): RelayBridgeStatus | null => {
  if (!isRecord(payload) || !isRecord(payload.status)) {
    return null;
  }

  const status = payload.status;
  const requestId = readString(status.requestId);
  const state = readString(status.state);
  const fillTxHash = readString(status.fillTxHash);

  if (
    !requestId ||
    (state !== "DONE" &&
      state !== "FAILED" &&
      state !== "PENDING" &&
      state !== "REFUNDED")
  ) {
    return null;
  }

  return {
    fillTxHash:
      fillTxHash && TX_HASH_PATTERN.test(fillTxHash) ? fillTxHash : null,
    requestId,
    state
  };
};

export interface RelayBridgeQuoteRequest {
  amount: string;
  destinationChainId: number;
  destinationCurrency: string;
  originChainId: number;
  originCurrency: string;
  recipient: string;
  /** In hundredths of a percent; the proxy's own when absent. */
  slippageBps?: number;
  /** Millionths of a dollar to turn into the other network's own coin. */
  topupGasAmount?: string;
  user: string;
  /**
   * What has to arrive. A proxy that knows it answers with `amountIn`; an older
   * one goes by `amount`, which is then a guess to go on from.
   */
  wantedOut?: string;
}

export const fetchRelayBridgeQuote = async (
  request: RelayBridgeQuoteRequest,
  receiveDecimals: number
): Promise<RelayBridgeRaw | null> => {
  const payload = await postRelayBridge({ action: "quote", ...request });

  return quoteFromRelayPayload(payload, receiveDecimals);
};

export const fetchRelayBridgeStatus = async (
  requestId: string
): Promise<RelayBridgeStatus | null> => {
  const payload = await postRelayBridge({ action: "status", requestId });

  return statusFromRelayPayload(payload);
};
