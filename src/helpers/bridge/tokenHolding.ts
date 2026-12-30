import { formatRawAmount } from "@/helpers/lifi/amount";
import type { LifiToken } from "@/helpers/lifi/types";

export interface BridgeTokenHolding {
  /** Smallest units; the row writes them in the reader's language. */
  amount: bigint;
  /** Null when the token has no USD price to multiply by. */
  valueUsd: number | null;
  /** Zero balances are "not owned", which the picker treats as a separate group. */
  isOwned: boolean;
}

/** Balance plus its dollar value, as the picker row states it. */
export const toTokenHolding = (
  token: LifiToken,
  balance: bigint | undefined
): BridgeTokenHolding => {
  const amount = balance ?? 0n;
  // What LI.FI warns of has a price nobody would pay.
  const price =
    token.priceUSD === null || token.trust === "flagged"
      ? null
      : Number(token.priceUSD);
  const units = Number(formatRawAmount(amount, token.decimals));

  return {
    amount,
    isOwned: amount > 0n,
    valueUsd:
      price !== null && Number.isFinite(price) && Number.isFinite(units)
        ? units * price
        : null
  };
};
