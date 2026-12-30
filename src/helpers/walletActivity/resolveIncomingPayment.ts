import { CONTRACTS } from "@/data/contracts";
import type {
  ExplorerInternalTransaction,
  WalletEarningItem
} from "@/helpers/walletActivity/types";

/**
 * Social payment fees are paid out as internal transfers sent by the post rule
 * attached to the post. Only those rows are earnings; every other inbound
 * transfer (owner top-ups, tips, gas refunds) lands in the same wallet but was
 * never a fee earned on a post, so it is not part of this ledger.
 */
const EARNINGS_SENDER_ADDRESSES = new Set([
  CONTRACTS.socialPaymentPostRule.toLowerCase()
]);

const parseWei = (value: string | undefined): bigint => {
  if (!value) {
    return 0n;
  }

  try {
    return BigInt(value);
  } catch {
    return 0n;
  }
};

const parseTimestamp = (value: string | undefined): number => {
  const seconds = Number(value);

  if (!Number.isFinite(seconds) || seconds <= 0) {
    return Date.now();
  }

  return seconds * 1000;
};

/**
 * One incoming native payment into the Lens account: the social payment author
 * share (fees other accounts paid on this account's posts).
 *
 * Sponsored batches pay out through internal transfers, so this list is the fee
 * ledger — not the wallet's whole transaction history. Anything that is not
 * money arriving at the account from the social payment rule is dropped.
 */
export const resolveIncomingPayment = (
  tx: ExplorerInternalTransaction,
  account: string
): WalletEarningItem | null => {
  const hash = tx.transactionHash;
  const amountWei = parseWei(tx.value);

  if (!hash || tx.isError === "1" || amountWei <= 0n) {
    return null;
  }

  if (tx.to?.toLowerCase() !== account.toLowerCase()) {
    return null;
  }

  const sender = tx.from?.toLowerCase();

  if (!sender || !EARNINGS_SENDER_ADDRESSES.has(sender)) {
    return null;
  }

  return {
    amountWei,
    hash,
    id: `${hash}:${tx.index ?? "0"}`,
    timestamp: parseTimestamp(tx.timeStamp)
  };
};
