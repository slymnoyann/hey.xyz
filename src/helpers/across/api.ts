import type {
  AcrossBridgeRaw,
  AcrossBridgeStatus
} from "@/helpers/across/types";
import {
  getAcrossFunctionUrl,
  getSupabaseConfig
} from "@/helpers/supabase/getSupabaseConfig";

const ACROSS_TIMEOUT_MS = 20_000;
const TX_HASH_PATTERN = /^0x[a-fA-F0-9]{64}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

const readInteger = (value: unknown): number | null =>
  typeof value === "number" && Number.isSafeInteger(value) ? value : null;

const postAcross = async (
  body: Record<string, unknown>
): Promise<Record<string, unknown> | null> => {
  const functionUrl = getAcrossFunctionUrl();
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
    signal: AbortSignal.timeout(ACROSS_TIMEOUT_MS)
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!isRecord(payload)) {
    return null;
  }

  if (!response.ok) {
    throw new Error(readString(payload.message) ?? "Across request failed");
  }

  return payload;
};

export const quoteFromAcrossPayload = (
  payload: unknown,
  receiveDecimals: number
): AcrossBridgeRaw | null => {
  if (!isRecord(payload) || !isRecord(payload.quote)) {
    return null;
  }

  const quote = payload.quote;
  const outputAmount = readString(quote.outputAmount);
  const inputAmount = readString(quote.inputAmount);
  const inputToken = readString(quote.inputToken);
  const outputToken = readString(quote.outputToken);
  const spokePoolAddress = readString(quote.spokePoolAddress);
  const exclusiveRelayer = readString(quote.exclusiveRelayer);
  const recipient = readString(quote.recipient);
  const isAddress = (value: string | null): value is string =>
    value !== null && /^0x[a-fA-F0-9]{40}$/.test(value);
  const message = readString(quote.message);
  const originChainId = readInteger(quote.originChainId);
  const destinationChainId = readInteger(quote.destinationChainId);
  const quoteTimestamp = readInteger(quote.quoteTimestamp);
  const fillDeadline = readInteger(quote.fillDeadline);
  const exclusivityDeadline = readInteger(quote.exclusivityDeadline);

  if (
    !(
      outputAmount &&
      inputAmount &&
      isAddress(inputToken) &&
      isAddress(outputToken) &&
      isAddress(spokePoolAddress) &&
      isAddress(exclusiveRelayer) &&
      isAddress(recipient) &&
      message &&
      originChainId &&
      destinationChainId &&
      quoteTimestamp !== null &&
      fillDeadline !== null &&
      exclusivityDeadline !== null &&
      /^[0-9]+$/.test(outputAmount) &&
      /^[0-9]+$/.test(inputAmount)
    )
  ) {
    return null;
  }

  return {
    destinationChainId,
    estimatedFillTimeSec: readInteger(quote.estimatedFillTimeSec),
    exclusiveRelayer,
    exclusivityDeadline,
    fillDeadline,
    inputAmount,
    inputToken,
    isNative: quote.isNative === true,
    message,
    originChainId,
    outputAmount,
    outputToken,
    quotedAt: Date.now(),
    quoteTimestamp,
    receiveDecimals,
    recipient,
    spokePoolAddress
  };
};

export const statusFromAcrossPayload = (
  payload: unknown
): AcrossBridgeStatus | null => {
  if (!isRecord(payload) || !isRecord(payload.status)) {
    return null;
  }

  const status = payload.status;
  const state = readString(status.state);
  const fillTxHash = readString(status.fillTxHash);

  if (state !== "DONE" && state !== "FAILED" && state !== "PENDING") {
    return null;
  }

  return {
    fillTxHash:
      fillTxHash && TX_HASH_PATTERN.test(fillTxHash) ? fillTxHash : null,
    state
  };
};

export interface AcrossQuoteRequest {
  amount: string;
  destinationChainId: number;
  isNative: boolean;
  originChainId: number;
  outputToken: string;
  recipient: string;
  token: string;
}

export const fetchAcrossQuote = async (
  request: AcrossQuoteRequest,
  receiveDecimals: number
): Promise<AcrossBridgeRaw | null> => {
  const payload = await postAcross({ action: "quote", ...request });

  return quoteFromAcrossPayload(payload, receiveDecimals);
};

export const fetchAcrossStatus = async ({
  originChainId,
  txHash
}: {
  originChainId: number;
  txHash: string;
}): Promise<AcrossBridgeStatus | null> => {
  const payload = await postAcross({
    action: "status",
    originChainId,
    txHash
  });

  return statusFromAcrossPayload(payload);
};
