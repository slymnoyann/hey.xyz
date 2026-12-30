/**
 * Who performed a social-payment action.
 *
 * Interaction HP is credited from `author_payout_events`, but that table records
 * the *payout* side: for a V2 comment/repost/quote receipt the `payer_address`
 * column holds the post author, and the paying account only appears in the
 * un-indexed `InteractionPrepaid.account` field. Daily HP eligibility is about
 * the actor, so those logs are normalized here instead of being re-decoded in
 * two places.
 */
import { decodeEventLog, getEventSelector, type Log } from "npm:viem@2.21.54";
import {
  INTERACTION_PREPAID_EVENT,
  INTERACTION_PREPAID_V2_EVENT,
  INTERACTION_PREPAID_V2_TOPIC0,
  PAYMENT_PROCESSED_EVENT,
  PAYMENT_PROCESSED_TOPIC0
} from "./authorPayoutChain.ts";

export const DAILY_HP_ACTION_TYPES = [0, 1, 2, 3] as const;

const INTERACTION_PREPAID_V1_TOPIC0 = getEventSelector(
  INTERACTION_PREPAID_EVENT
).toLowerCase();

export interface DailyHpActor {
  account_address: string;
  action_type: number;
  tx_hash: string;
  log_index: number;
  block_timestamp: string;
}

const normalize = (address: string): string => address.toLowerCase();

const isDailyHpActionType = (value: number): boolean =>
  DAILY_HP_ACTION_TYPES.includes(value as 0 | 1 | 2 | 3);

const ZERO_ADDRESS_PATTERN = /^0x0{40}$/i;

/**
 * Extracts the paying account from a payment log.
 *
 * The event is selected by `topic0`, not by "which ABI happens to decode": some
 * viem versions accept trailing data, so a wider event can decode against a
 * narrower ABI and silently yield the wrong actor.
 *
 * - `PaymentProcessed` (Action Hub): payer is indexed.
 * - `InteractionPrepaid` V1: payer sits in the data payload.
 * - `InteractionPrepaid` V2: `account` is the paying Lens account; `executor` is
 *   the transaction sender and only used as a fallback when `account` is zero.
 */
export const parseDailyHpActor = (
  log: Log
): Omit<DailyHpActor, "block_timestamp"> | null => {
  const topic0 = (log.topics[0] ?? "").toLowerCase();
  const txHash = String(log.transactionHash ?? "");
  const logIndex = Number(log.logIndex ?? 0);

  if (!txHash) {
    return null;
  }

  const decode = <T>(abi: T, eventName: string) => {
    try {
      return decodeEventLog({
        abi: [abi] as never,
        data: log.data,
        eventName,
        topics: log.topics as never
      });
    } catch {
      return null;
    }
  };

  if (topic0 === PAYMENT_PROCESSED_TOPIC0) {
    const decoded = decode<typeof PAYMENT_PROCESSED_EVENT>(
      PAYMENT_PROCESSED_EVENT,
      "PaymentProcessed"
    );
    const args = decoded?.args as
      | { actionType?: number; payer?: string }
      | undefined;
    const actionType = Number(args?.actionType ?? -1);

    if (!args?.payer || !isDailyHpActionType(actionType)) {
      return null;
    }

    return {
      account_address: normalize(args.payer),
      action_type: actionType,
      log_index: logIndex,
      tx_hash: txHash
    };
  }

  if (topic0 === INTERACTION_PREPAID_V2_TOPIC0.toLowerCase()) {
    const decoded = decode<typeof INTERACTION_PREPAID_V2_EVENT>(
      INTERACTION_PREPAID_V2_EVENT,
      "InteractionPrepaid"
    );
    const args = decoded?.args as
      | { account?: string; actionType?: number; executor?: string }
      | undefined;
    const actionType = Number(args?.actionType ?? -1);

    if (!isDailyHpActionType(actionType)) {
      return null;
    }

    const account = (args?.account ?? "").trim();
    const executor = (args?.executor ?? "").trim();
    const payer =
      account && !ZERO_ADDRESS_PATTERN.test(account) ? account : executor;

    if (!payer) {
      return null;
    }

    return {
      account_address: normalize(payer),
      action_type: actionType,
      log_index: logIndex,
      tx_hash: txHash
    };
  }

  if (topic0 === INTERACTION_PREPAID_V1_TOPIC0) {
    const decoded = decode<typeof INTERACTION_PREPAID_EVENT>(
      INTERACTION_PREPAID_EVENT,
      "InteractionPrepaid"
    );
    const args = decoded?.args as
      | { actionType?: number; payer?: string }
      | undefined;
    const actionType = Number(args?.actionType ?? -1);

    if (!args?.payer || !isDailyHpActionType(actionType)) {
      return null;
    }

    return {
      account_address: normalize(args.payer),
      action_type: actionType,
      log_index: logIndex,
      tx_hash: txHash
    };
  }

  return null;
};

export const buildDailyHpActorRows = (
  logs: readonly Log[],
  resolveTimestamp: (blockNumber: bigint) => string | undefined
): DailyHpActor[] => {
  const rows: DailyHpActor[] = [];
  const seen = new Set<string>();

  for (const log of logs) {
    const actor = parseDailyHpActor(log);

    if (!actor) {
      continue;
    }

    const key = `${actor.tx_hash}:${actor.log_index}`;

    if (seen.has(key)) {
      continue;
    }

    const blockNumber = log.blockNumber ? BigInt(log.blockNumber) : 0n;
    const timestamp = resolveTimestamp(blockNumber) ?? new Date().toISOString();

    seen.add(key);
    rows.push({ ...actor, block_timestamp: timestamp });
  }

  return rows;
};

export const dailyHpActionDay = (isoTimestamp: string): string =>
  isoTimestamp.slice(0, 10);
