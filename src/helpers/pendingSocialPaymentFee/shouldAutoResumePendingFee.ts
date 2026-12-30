import {
  isPendingFeeResumeInFlight,
  resolvePendingFeeResumeCoalesceKey
} from "@/helpers/pendingSocialPaymentFee/coalescePendingFeeResume";
import {
  hasExhaustedPendingFeeAutoResume,
  shouldBackoffPendingFeeFailure
} from "@/helpers/pendingSocialPaymentFee/pendingFeeRetryBackoff";
import { isSocialPaymentFeeBatchInFlight } from "@/helpers/pendingSocialPaymentFee/socialPaymentFeeBatchGuard";
import type { PendingSocialPaymentFeeRecord } from "@/store/persisted/usePendingSocialPaymentFeeStore";

const INDEXER_TIMEOUT_AUTO_RESUME_GRACE_MS = 5 * 60_000;
/** Stop quietly retrying an indexer miss after a day. The record stays, marked unknown. */
export const INDEXER_TIMEOUT_UNKNOWN_AFTER_MS = 24 * 60 * 60 * 1000;

export const isIndexerTimeoutExpired = (
  record: PendingSocialPaymentFeeRecord
): boolean =>
  record.failureReason === "indexer_timeout" &&
  Date.now() - record.startedAt >= INDEXER_TIMEOUT_UNKNOWN_AFTER_MS;

export const shouldAutoResumePendingFee = (
  record: PendingSocialPaymentFeeRecord
): boolean => {
  if (record.status === "processing") {
    return false;
  }

  const coalesceKey = resolvePendingFeeResumeCoalesceKey(record);

  if (
    isPendingFeeResumeInFlight(coalesceKey) ||
    isSocialPaymentFeeBatchInFlight(coalesceKey)
  ) {
    return false;
  }

  const isTransientFailure = shouldBackoffPendingFeeFailure(
    record.failureReason
  );

  if (
    isTransientFailure &&
    hasExhaustedPendingFeeAutoResume(record.retryCount)
  ) {
    return false;
  }

  if (
    isTransientFailure &&
    typeof record.nextRetryAt === "number" &&
    Date.now() < record.nextRetryAt
  ) {
    return false;
  }

  if (record.failureReason === "indexer_unknown") {
    return false;
  }

  if (record.failureReason !== "indexer_timeout") {
    return true;
  }

  if (isIndexerTimeoutExpired(record)) {
    return false;
  }

  return Date.now() - record.startedAt >= INDEXER_TIMEOUT_AUTO_RESUME_GRACE_MS;
};
