/**
 * Pure planning helpers for the daily HP evidence scan.
 *
 * Deliberately free of `npm:` imports so Vitest can load it in Node: the
 * chain-touching half lives in the `daily-hp-claim` function.
 */

export const DAILY_HP_SCAN_CHUNK_SIZE = 1500n;
export const DAILY_HP_SCAN_MAX_CHUNKS = 2;
export const DAILY_HP_SCAN_BUDGET_MS = 20_000;

export interface DailyHpScanChunk {
  fromBlock: bigint;
  toBlock: bigint;
}

/** Walks backwards from `toBlock` in fixed-size windows. */
export const nextDailyHpScanChunk = (
  toBlock: bigint,
  chunkSize: bigint = DAILY_HP_SCAN_CHUNK_SIZE
): DailyHpScanChunk => {
  if (toBlock <= 0n) {
    return { fromBlock: 0n, toBlock: 0n };
  }

  const size = chunkSize > 0n ? chunkSize : DAILY_HP_SCAN_CHUNK_SIZE;
  const fromBlock = toBlock >= size ? toBlock - size + 1n : 0n;

  return { fromBlock, toBlock };
};

/**
 * True when the window starts before 00:00 UTC. The window is still scanned —
 * it may straddle the boundary — but the loop stops afterwards.
 */
export const isDailyHpChunkBeforeDayStart = (
  chunkStartSeconds: number | null,
  dayStartSeconds: number
): boolean =>
  chunkStartSeconds !== null &&
  Number.isFinite(chunkStartSeconds) &&
  chunkStartSeconds < dayStartSeconds;

export const resolveDailyHpScanRemainingMs = (
  deadlineMs: number,
  nowMs: number
): number => Math.max(deadlineMs - nowMs, 0);

export const hasDailyHpScanBudget = (
  deadlineMs: number,
  nowMs: number
): boolean => resolveDailyHpScanRemainingMs(deadlineMs, nowMs) > 0;

export interface DailyHpEvidenceCandidate {
  action_type: number;
  payer_address: string;
  payout_author_address: string;
  payout_role?: string | null;
  source?: string | null;
}

/**
 * HP recipient for one payout row. Mirrors public.leaderboard_hp_for_action():
 * a paid post credits its author, a paid comment/repost/quote credits the payer.
 */
export const resolveDailyHpHpRecipient = (
  row: DailyHpEvidenceCandidate
): string =>
  row.action_type === 0
    ? row.payout_author_address.toLowerCase()
    : row.payer_address.toLowerCase();

export const isDailyHpEvidenceRow = (
  row: DailyHpEvidenceCandidate,
  accountAddress: string
): boolean => {
  if (row.action_type < 0 || row.action_type > 3) {
    return false;
  }

  if ((row.payout_role ?? "author") !== "author") {
    return false;
  }

  // V2 `SharesDistributed` (`source = "post_rule"`) records the original post
  // author as `payer_address` for comments/reposts/quotes, NOT the user who
  // performed the interaction. Those actions are attributed exclusively via
  // `InteractionPrepaid` -> `daily_hp_actions`.
  if (row.action_type !== 0 && row.source === "post_rule") {
    return false;
  }

  return resolveDailyHpHpRecipient(row) === accountAddress.toLowerCase();
};
