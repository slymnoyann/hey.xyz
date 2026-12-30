/**
 * Verification for the daily HP tokenized-stock trade task (action type 4).
 *
 * When a user completes a buy or sell on hey.xyz/stock, the trade panel reports
 * the Base transaction hash. The `daily-hp-claim` function reads the receipt,
 * transaction and block directly from Base and counts it when:
 *   1. The transaction succeeded today (UTC).
 *   2. It was sent by the Lens account's owner wallet.
 *   3. Its logs include a B20 tokenized-stock ERC-20 Transfer to or from that wallet.
 *
 * Shares moved to or from Aave as collateral are not a trade and do not count.
 *
 * Deliberately free of `npm:` imports so Vitest can load it in Node.
 */

import { AAVE_STOCKS_HUB_ADDRESS } from "./stockCostBasis.ts";

export const DAILY_HP_STOCK_TRADE_ACTION_TYPE = 4;

/** Every Coinbase B20 tokenized equity shares this prefix. */
const B20_STOCK_PREFIX = /^0xb2000000000000000000[a-f0-9]{20}$/;

export const STOCK_TRADE_TX_HASH_PATTERN = /^0x[a-fA-F0-9]{64}$/;

/** keccak256("Transfer(address,address,uint256)") */
export const ERC20_TRANSFER_TOPIC0 =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export const isB20StockToken = (address: string): boolean =>
  B20_STOCK_PREFIX.test(address.toLowerCase());

export interface StockTradeReceiptLog {
  address: string;
  logIndex: number;
  topics: readonly string[];
}

export interface StockTradeEvidence {
  /** Seconds since the epoch. */
  blockTimestamp: number;
  from: string;
  logs: readonly StockTradeReceiptLog[];
  status: "reverted" | "success";
}

export type StockTradeRejection =
  | "not_owner_wallet"
  | "not_today"
  | "no_share_transfer"
  | "reverted";

/** 32-byte topic of an indexed address, as logs carry it. */
const topicAddress = (topic: string | undefined): string | null =>
  topic && /^0x[a-fA-F0-9]{64}$/.test(topic)
    ? `0x${topic.slice(26).toLowerCase()}`
    : null;

/**
 * The fill itself: a B20 share moving out of (sell) or into (buy) the wallet.
 * Returns that log's index, which keys the daily HP action row.
 */
export const findStockShareTransferLogIndex = (
  logs: readonly StockTradeReceiptLog[],
  wallet: string
): number | null => {
  const normalizedWallet = wallet.toLowerCase();

  for (const log of logs) {
    if (
      !isB20StockToken(log.address) ||
      log.topics[0]?.toLowerCase() !== ERC20_TRANSFER_TOPIC0
    ) {
      continue;
    }

    const from = topicAddress(log.topics[1]);
    const to = topicAddress(log.topics[2]);

    if (from === AAVE_STOCKS_HUB_ADDRESS || to === AAVE_STOCKS_HUB_ADDRESS) {
      continue;
    }

    if (from === normalizedWallet || to === normalizedWallet) {
      return log.logIndex;
    }
  }

  return null;
};

export const utcDayOf = (timestampMs: number): string =>
  new Date(timestampMs).toISOString().slice(0, 10);

/**
 * Checks that a Base transaction is a successful stock buy or sell by the
 * account's owner wallet on today's UTC day.
 */
export const evaluateHeyStockTrade = ({
  evidence,
  nowMs,
  ownerWallet
}: {
  evidence: StockTradeEvidence;
  nowMs: number;
  ownerWallet: string;
}):
  | { logIndex: number; ok: true }
  | { ok: false; reason: StockTradeRejection } => {
  const owner = ownerWallet.toLowerCase();

  if (evidence.status !== "success") {
    return { ok: false, reason: "reverted" };
  }

  if (evidence.from.toLowerCase() !== owner) {
    return { ok: false, reason: "not_owner_wallet" };
  }

  if (utcDayOf(evidence.blockTimestamp * 1000) !== utcDayOf(nowMs)) {
    return { ok: false, reason: "not_today" };
  }

  const logIndex = findStockShareTransferLogIndex(evidence.logs, owner);

  if (logIndex === null) {
    return { ok: false, reason: "no_share_transfer" };
  }

  return { logIndex, ok: true };
};
