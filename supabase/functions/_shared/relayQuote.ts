/**
 * Relay's quotes, version 3 of its API: where to ask, and how to read an answer.
 * Pure, so it runs under vitest as well as Deno.
 *
 * Version 2 stops answering on 2027-02-23. Version 3 answers nobody without a
 * key, and refuses a request with a parameter it does not know:
 * https://docs.relay.link/references/api/api_guides/migrating-to-quote-v3
 */
export const RELAY_QUOTE_URL = "https://api.relay.link/quote/v3";

/** One transaction of a recipe, ready for a wallet. */
export interface RelayStep {
  chainId: number;
  data: string;
  id: string;
  to: string;
  value: string;
}

const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const HEX_DATA_PATTERN = /^0x[a-fA-F0-9]*$/;
const UINT_PATTERN = /^[0-9]{1,78}$/;

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

/** A sum of dollars; null where Relay has no price, which is not zero. */
export const readRelayUsd = (value: unknown): number | null => {
  const text = typeof value === "number" ? String(value) : value;

  if (typeof text !== "string" || text.trim() === "") {
    return null;
  }

  const usd = Number(text);

  return Number.isFinite(usd) ? usd : null;
};

const readStep = (value: unknown, index: number): RelayStep | null => {
  const step = asRecord(value);
  const transaction = asRecord(step?.data);

  // A signature step is a permit, which is never asked for.
  if (!(transaction && step?.kind === "transaction")) {
    return null;
  }

  const { chainId, data, to, value: rawValue } = transaction;
  const amount =
    typeof rawValue === "string" || typeof rawValue === "number"
      ? String(rawValue).trim()
      : "0";

  if (
    typeof chainId !== "number" ||
    !Number.isInteger(chainId) ||
    chainId <= 0 ||
    typeof to !== "string" ||
    !EVM_ADDRESS_PATTERN.test(to) ||
    typeof data !== "string" ||
    !HEX_DATA_PATTERN.test(data) ||
    // Never turn an amount that cannot be read into one that sends nothing.
    !UINT_PATTERN.test(amount)
  ) {
    return null;
  }

  return {
    chainId,
    data,
    id: typeof step.id === "string" ? step.id : `step-${index}`,
    to: to.toLowerCase(),
    value: amount
  };
};

/**
 * The transactions to sign, in order. Null where one of them cannot be read:
 * half a recipe could take the approval and never send the money.
 */
export const readRelaySteps = (
  value: unknown,
  maxSteps: number
): RelayStep[] | null => {
  const open = (Array.isArray(value) ? value : []).filter(
    (step) => asRecord(step)?.status !== "complete"
  );

  if (open.length === 0 || open.length > maxSteps) {
    return null;
  }

  const steps = open.map(readStep);

  return steps.every((step) => step !== null) ? (steps as RelayStep[]) : null;
};

/**
 * What Relay keeps: carrying it out, its own fee and the app's. What a trade
 * loses on the price (`swap`) is no fee, and neither are coins for the other
 * network's fee, which Relay counts among the costs of carrying it out though
 * they arrive. Costs come as negative dollars.
 */
export const readRelayFeeUsd = (
  fees: unknown,
  topUpUsd: number
): number | null => {
  const record = asRecord(fees);
  const parts = ["execution", "platform", "app"].map((name) =>
    readRelayUsd(asRecord(record?.[name])?.usd)
  );

  return parts.some((usd) => usd === null)
    ? null
    : Math.max(
        0,
        -parts.reduce<number>((sum, usd) => sum + (usd ?? 0), 0) - topUpUsd
      );
};

/**
 * The key is missing or not accepted. That is ours to fix and says nothing about
 * a route, so it must never pass for "no route".
 */
export const isRelayKeyRefused = (status: number): boolean =>
  status === 401 || status === 403;

/** Whether Relay looked at the request and has no quote for it. */
export const isRelayRefusal = (status: number): boolean =>
  status >= 400 && status < 500 && status !== 429 && !isRelayKeyRefused(status);
