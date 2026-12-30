import { isGasZipOutboundChain } from "@/helpers/gaszip/chains";
import {
  GASZIP_QUOTE_MAX_AGE_MS,
  type GasZipChain,
  type GasZipDepositStatus,
  type GasZipLeg,
  type GasZipQuote,
  type GasZipRefuel,
  type GasZipStatus
} from "@/helpers/gaszip/types";
import {
  getGasZipFunctionUrl,
  getSupabaseConfig
} from "@/helpers/supabase/getSupabaseConfig";

const GASZIP_TIMEOUT_MS = 20_000;
const GASZIP_STATUSES: ReadonlySet<string> = new Set<GasZipStatus>([
  "CANCELLED",
  "CONFIRMED",
  "PENDING",
  "PRIORITY",
  "SEEN"
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

const readInteger = (value: unknown): number | null =>
  typeof value === "number" && Number.isSafeInteger(value) ? value : null;

const readNumber = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const readStatus = (value: unknown): GasZipStatus =>
  typeof value === "string" && GASZIP_STATUSES.has(value)
    ? (value as GasZipStatus)
    : "PENDING";

const postGasZip = async (
  body: Record<string, unknown>
): Promise<Record<string, unknown> | null> => {
  const functionUrl = getGasZipFunctionUrl();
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
    signal: AbortSignal.timeout(GASZIP_TIMEOUT_MS)
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!isRecord(payload)) {
    return null;
  }

  if (!response.ok) {
    throw new Error(readString(payload.message) ?? "Gas.zip request failed");
  }

  return payload;
};

const readChain = (value: unknown): GasZipChain | null => {
  if (!isRecord(value)) {
    return null;
  }

  const chainId = readInteger(value.chainId);
  const short = readInteger(value.short);

  if (!(chainId && short)) {
    return null;
  }

  return {
    chainId,
    name: readString(value.name) ?? String(chainId),
    priceUsd: readNumber(value.priceUsd) ?? 0,
    short,
    symbol: readString(value.symbol) ?? ""
  };
};

/**
 * Gas.zip lists pseudo entries for token-specific routes (for example Base
 * USDC) whose ids are not native chain ids. Intersecting with the bridge
 * catalog keeps only catalog chains Gas.zip can deliver to.
 */
export const chainsFromGasZipPayload = (
  payload: unknown
): Map<number, GasZipChain> => {
  const chains =
    isRecord(payload) && Array.isArray(payload.chains) ? payload.chains : [];
  const result = new Map<number, GasZipChain>();

  for (const rawChain of chains) {
    const chain = readChain(rawChain);

    if (chain && isGasZipOutboundChain(chain.chainId)) {
      result.set(chain.chainId, chain);
    }
  }

  return result;
};

/**
 * Gas.zip may return `expires` as seconds or milliseconds depending on the
 * deployment. Values above 1e12 are already epoch milliseconds.
 */
export const normalizeGasZipExpiresAt = (
  value: unknown,
  now = Date.now()
): number => {
  const fallback = now + GASZIP_QUOTE_MAX_AGE_MS;

  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return fallback;
  }

  const milliseconds = value > 1_000_000_000_000 ? value : value * 1_000;

  return milliseconds > now ? milliseconds : fallback;
};

/**
 * What is about to be signed has to name the wallet that was asked for: type 1
 * goes to whoever sends it, type 2 to the address that follows.
 */
const goesToRecipient = (
  calldata: string,
  {
    fromAddress,
    toAddress
  }: Pick<GasZipQuoteRequest, "fromAddress" | "toAddress">
): boolean => {
  const data = calldata.toLowerCase();
  const recipient = toAddress.toLowerCase();

  return data.startsWith("0x01")
    ? fromAddress.toLowerCase() === recipient
    : data.startsWith(`0x02${recipient.slice(2)}`);
};

export interface GasZipQuoteRequest {
  depositChainId: number;
  depositWei: string;
  fromAddress: string;
  outboundChainId: number;
  toAddress: string;
}

export const quoteFromGasZipPayload = (
  payload: unknown,
  request: GasZipQuoteRequest,
  now = Date.now()
): GasZipQuote | null => {
  const quote =
    isRecord(payload) && isRecord(payload.quote) ? payload.quote : null;
  const calldata = readString(quote?.calldata);
  const expected = readString(quote?.expected);

  if (!(quote && calldata && expected && goesToRecipient(calldata, request))) {
    return null;
  }

  return {
    calldata: calldata as `0x${string}`,
    depositChainId: request.depositChainId,
    depositWei: request.depositWei,
    expectedWei: expected,
    expiresAt: normalizeGasZipExpiresAt(quote.expires, now),
    gasWei: readString(quote.gas),
    quotedAt: now,
    speedSeconds: readNumber(quote.speed),
    toAddress: request.toAddress as `0x${string}`,
    usd: readNumber(quote.usd)
  };
};

export interface GasZipRefuelRequest {
  depositChainId: number;
  depositWei: string;
  fromAddress: string;
  outboundChainIds: number[];
  toAddress: string;
}

export interface GasZipRefuelAnswer {
  /** Networks that cannot be served right now; without them it may work. */
  failed: number[];
  refuel: GasZipRefuel | null;
}

const readLeg = (value: unknown): GasZipLeg | null => {
  const leg = isRecord(value) ? value : null;
  const chainId = readInteger(leg?.chain);
  const expectedWei = readString(leg?.expected);

  return chainId && expectedWei && /^\d+$/.test(expectedWei)
    ? {
        chainId,
        expectedWei,
        speedSeconds: readNumber(leg?.speed),
        usd: readNumber(leg?.usd)
      }
    : null;
};

export const refuelFromGasZipPayload = (
  payload: unknown,
  request: GasZipRefuelRequest,
  now = Date.now()
): GasZipRefuelAnswer => {
  const answer = isRecord(payload) ? payload : {};
  const quote = isRecord(answer.quote) ? answer.quote : null;
  const failed = (Array.isArray(answer.failed) ? answer.failed : []).filter(
    (item): item is number => readInteger(item) !== null
  );
  const legs = (Array.isArray(quote?.legs) ? quote.legs : [])
    .map(readLeg)
    .filter((leg): leg is GasZipLeg => leg !== null);
  const calldata = readString(quote?.calldata);
  // Every network asked for, each once: a deposit for any other set is not it.
  const isComplete =
    legs.length === request.outboundChainIds.length &&
    request.outboundChainIds.every((chainId) =>
      legs.some((leg) => leg.chainId === chainId)
    );

  if (
    !(
      quote &&
      calldata &&
      /^0x[a-fA-F0-9]+$/.test(calldata) &&
      goesToRecipient(calldata, request) &&
      isComplete
    )
  ) {
    return { failed, refuel: null };
  }

  const speeds = legs.flatMap(({ speedSeconds }) => speedSeconds ?? []);
  const worths = legs.flatMap(({ usd }) => usd ?? []);

  return {
    failed,
    refuel: {
      legs,
      quote: {
        calldata: calldata as `0x${string}`,
        depositChainId: request.depositChainId,
        depositWei: request.depositWei,
        expectedWei: legs[0].expectedWei,
        expiresAt: normalizeGasZipExpiresAt(quote.expires, now),
        gasWei: null,
        quotedAt: now,
        // It is done when the last one has it.
        speedSeconds: speeds.length > 0 ? Math.max(...speeds) : null,
        toAddress: request.toAddress as `0x${string}`,
        usd:
          worths.length === legs.length
            ? worths.reduce((sum, usd) => sum + usd, 0)
            : null
      }
    }
  };
};

export const statusFromGasZipPayload = (
  payload: unknown
): GasZipDepositStatus | null => {
  const status =
    isRecord(payload) && isRecord(payload.status) ? payload.status : null;
  const deposit = isRecord(status?.deposit) ? status.deposit : null;
  const depositHash = readString(deposit?.hash);
  const depositChain = readInteger(deposit?.chain);

  if (!(deposit && depositHash && depositChain)) {
    return null;
  }

  const rawTransactions = Array.isArray(status?.txs) ? status.txs : [];

  return {
    deposit: {
      block: readInteger(deposit.block) ?? 0,
      chain: depositChain,
      hash: depositHash,
      log: readInteger(deposit.log) ?? 0,
      sender: readString(deposit.sender) ?? "",
      shorts: Array.isArray(deposit.shorts)
        ? deposit.shorts.filter(
            (item): item is number => readInteger(item) !== null
          )
        : [],
      status: readStatus(deposit.status),
      time: readInteger(deposit.time) ?? 0,
      to: readString(deposit.to) ?? "",
      usd: readNumber(deposit.usd) ?? 0,
      value: readString(deposit.value) ?? "0"
    },
    txs: rawTransactions.flatMap((value) => {
      if (!isRecord(value)) {
        return [];
      }

      const hash = readString(value.hash);
      const chain = readInteger(value.chain);

      if (!(hash && chain)) {
        return [];
      }

      return [
        {
          cancelled: value.cancelled === true,
          chain,
          hash,
          nonce: readInteger(value.nonce) ?? 0,
          refund: value.refund === true,
          signer: readString(value.signer) ?? "",
          status: readStatus(value.status),
          time: readInteger(value.time) ?? 0,
          to: readString(value.to) ?? "",
          usd: readNumber(value.usd) ?? 0,
          value: readNumber(value.value) ?? 0
        }
      ];
    })
  };
};

export const fetchGasZipChains = async (): Promise<Map<number, GasZipChain>> =>
  chainsFromGasZipPayload(await postGasZip({ action: "chains" }));

export const fetchGasZipQuote = async (
  request: GasZipQuoteRequest
): Promise<GasZipQuote | null> =>
  quoteFromGasZipPayload(
    await postGasZip({
      action: "quote",
      depositChain: request.depositChainId,
      depositWei: request.depositWei,
      from: request.fromAddress,
      outboundChain: request.outboundChainId,
      to: request.toAddress
    }),
    request
  );

/** One deposit for several networks. An older proxy does not know the question. */
export const fetchGasZipRefuel = async (
  request: GasZipRefuelRequest
): Promise<GasZipRefuelAnswer> =>
  refuelFromGasZipPayload(
    await postGasZip({
      action: "refuel",
      depositChain: request.depositChainId,
      depositWei: request.depositWei,
      from: request.fromAddress,
      outboundChains: request.outboundChainIds,
      to: request.toAddress
    }),
    request
  );

export const fetchGasZipDeposit = async (
  hash: string
): Promise<GasZipDepositStatus | null> =>
  statusFromGasZipPayload(await postGasZip({ action: "status", txHash: hash }));
