/** Native gas kept back so a "Max" send can still pay for the bridge tx. */
export const NATIVE_GAS_RESERVE = 400_000_000_000_000n;
/** What a transfer costs where the coin is worth cents: far more coins. */
const GAS_RESERVE_USD = 0.05;

/**
 * How much of a network's own coin has to stay behind. The same number of coins
 * for all left a POL or S wallet that had sent its "Max" unable to pay.
 */
export const nativeGasReserve = (
  symbol: string,
  priceUsd: number | null
): bigint => {
  if (symbol.toUpperCase() === "ETH" || !(priceUsd && priceUsd > 0)) {
    return NATIVE_GAS_RESERVE;
  }

  const coins =
    BigInt(Math.ceil((GAS_RESERVE_USD / priceUsd) * 1e9)) * 10n ** 9n;

  return coins > NATIVE_GAS_RESERVE ? coins : NATIVE_GAS_RESERVE;
};

export type ParsedAmount =
  | { kind: "empty" }
  | { kind: "invalid" }
  | { kind: "precision"; maxDecimals: number }
  | { kind: "ok"; value: bigint };

const DECIMAL_INPUT_PATTERN = /^\d*(?:[.,]\d*)?$/;

/**
 * Reads the amount field as the user types. Unlike `parseDecimalAmount` it says
 * *why* a value is unusable, so the form can show a reason instead of silently
 * disabling the button.
 */
export const parseAmountInput = (
  input: string,
  decimals: number
): ParsedAmount => {
  const trimmed = input.trim().replace(",", ".");

  if (!trimmed) {
    return { kind: "empty" };
  }

  if (!(DECIMAL_INPUT_PATTERN.test(trimmed) && trimmed !== ".")) {
    return { kind: "invalid" };
  }

  const [whole, fraction = ""] = trimmed.split(".");

  if (fraction.length > decimals) {
    return { kind: "precision", maxDecimals: decimals };
  }

  const digits = `${whole || "0"}${fraction.padEnd(decimals, "0")}`;
  const raw = digits.replace(/^0+(?=\d)/, "");
  const value = BigInt(raw);

  return value === 0n ? { kind: "empty" } : { kind: "ok", value };
};

export type AmountIssue =
  | { kind: "empty" }
  | { kind: "invalid" }
  | { kind: "decimals"; maxDecimals: number }
  | { kind: "insufficient"; balance: bigint }
  | { kind: "gasReserve"; required: bigint; available: bigint };

interface ResolveAmountIssueParams {
  amount: string;
  balance: bigint | null;
  decimals: number;
  /** Zero for a token: only a network's own coin pays its fees. */
  gasReserve: bigint;
  parsed: bigint | null;
}

/** Largest amount the field may hold, keeping the native gas reserve back. */
export const spendableBalance = (
  balance: bigint,
  gasReserve: bigint
): bigint => (balance > gasReserve ? balance - gasReserve : 0n);

const checkedBalance = (
  parsed: bigint,
  balance: bigint,
  gasReserve: bigint
): AmountIssue | null => {
  if (parsed > balance) {
    return { balance, kind: "insufficient" };
  }

  const available = spendableBalance(balance, gasReserve);

  return parsed <= available
    ? null
    : { available, kind: "gasReserve", required: parsed };
};

export const resolveAmountIssue = ({
  amount,
  balance,
  decimals,
  gasReserve,
  parsed
}: ResolveAmountIssueParams): AmountIssue | null => {
  if (!amount.trim()) {
    return { kind: "empty" };
  }

  if (parsed === null) {
    const reading = parseAmountInput(amount, decimals);

    if (reading.kind === "precision") {
      return { kind: "decimals", maxDecimals: reading.maxDecimals };
    }

    if (reading.kind === "invalid") {
      return { kind: "invalid" };
    }

    return { kind: "empty" };
  }

  if (balance === null) {
    return null;
  }

  return checkedBalance(parsed, balance, gasReserve);
};

export const isRecipientValid = (value: string): boolean =>
  /^0x[a-fA-F0-9]{40}$/.test(value.trim());
