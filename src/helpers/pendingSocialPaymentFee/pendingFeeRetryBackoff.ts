import type { PendingSocialPaymentFeeFailureReason } from "@/helpers/pendingSocialPaymentFee/pendingFeeFailureReason";

/**
 * A batch that failed for a transient reason is worth retrying, but not in a hot
 * loop: five attempts with growing gaps covers a throttled RPC or a restarting
 * indexer, and stops the console spam once the failure is clearly persistent.
 */
export const PENDING_FEE_MAX_AUTO_RESUME_ATTEMPTS = 5;

const BASE_RETRY_DELAY_MS = 60_000;
const MAX_RETRY_DELAY_MS = 30 * 60_000;

const BACKOFF_FAILURE_REASONS: ReadonlySet<PendingSocialPaymentFeeFailureReason> =
  new Set(["batch_failed", "wallet_disconnected"]);

/**
 * Only reasons that a later attempt can actually fix are backed off. Balance and
 * signless problems wait for the user, and `indexer_timeout` has its own grace.
 */
export const shouldBackoffPendingFeeFailure = (
  reason: PendingSocialPaymentFeeFailureReason | undefined
): boolean => (reason ? BACKOFF_FAILURE_REASONS.has(reason) : false);

/** 1m, 2m, 4m, 8m, 16m — capped at 30m. */
export const computePendingFeeRetryDelayMs = (retryCount: number): number => {
  const exponent = Math.max(0, Math.min(retryCount - 1, 5));

  return Math.min(BASE_RETRY_DELAY_MS * 2 ** exponent, MAX_RETRY_DELAY_MS);
};

export const hasExhaustedPendingFeeAutoResume = (
  retryCount: number | undefined
): boolean =>
  typeof retryCount === "number" &&
  retryCount >= PENDING_FEE_MAX_AUTO_RESUME_ATTEMPTS;

/** Unix ms when the record may be auto-resumed again. */
export const computePendingFeeNextRetryAt = (
  reason: PendingSocialPaymentFeeFailureReason | undefined,
  retryCount: number,
  now = Date.now()
): number | undefined =>
  shouldBackoffPendingFeeFailure(reason)
    ? now + computePendingFeeRetryDelayMs(retryCount)
    : undefined;
