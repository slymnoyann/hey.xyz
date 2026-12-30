import { formatRawAmount, parseDecimalAmount } from "./lifi/amount";

const GHO_DECIMALS = 18;

/** Stays in the account: Lens takes its network fees in GHO. */
export const WITHDRAW_RESERVE = 30_000_000_000_000_000n;

export const withdrawText = (raw: bigint) => formatRawAmount(raw, GHO_DECIMALS);

export const withdrawRaw = (input: string) => {
  if (!/^\d*([.,]\d*)?$/.test(input.trim())) return null;
  const value = input.trim().replace(",", ".").replace(/^\./, "0.");
  return parseDecimalAmount(
    value.endsWith(".") ? value.slice(0, -1) : value,
    GHO_DECIMALS
  );
};

/**
 * A balance as Lens writes it: whole GHO with decimals ("219.865"), or the
 * smallest unit where the integer is longer than any balance could be.
 */
export const balanceRaw = (value: string): bigint => {
  const text = value.trim();

  return /^\d+$/.test(text) && text.length > GHO_DECIMALS
    ? BigInt(text)
    : (withdrawRaw(text) ?? 0n);
};

export const spendableWei = (balance: bigint) =>
  balance > WITHDRAW_RESERVE ? balance - WITHDRAW_RESERVE : 0n;
