import {
  INDEXER_POLL_TRANSACTION_STATUS_TIMEOUT_MS,
  INDEXER_SETTLE_PATIENCE_MS
} from "@/helpers/indexerPollBackoff";
import {
  type FetchLensTransactionStatus,
  waitForLensTransactionStatusFinished
} from "@/helpers/publish/waitForLensTransactionStatusFinished";

const TRANSACTION_WAIT_LOG = "[Hey TransactionWait]";

/**
 * The network has the transaction; Lens may take another minute to show it. A
 * finished transaction must not look unfinished for that long, so this returns
 * after a moment either way, and what needs Lens to know follows by itself.
 *
 * Rejects only while someone is still waiting; later a refusal goes to
 * `onLateError`.
 */
export const settleTransaction = async ({
  fetchTransactionStatus,
  hash,
  onIndexed,
  onLateError,
  patienceMs = INDEXER_SETTLE_PATIENCE_MS
}: {
  fetchTransactionStatus: FetchLensTransactionStatus;
  hash: string;
  onIndexed?: () => unknown;
  onLateError: (error: unknown) => void;
  patienceMs?: number;
}): Promise<void> => {
  const settled = waitForLensTransactionStatusFinished({
    deadlineMs: Date.now() + INDEXER_POLL_TRANSACTION_STATUS_TIMEOUT_MS,
    fetchTransactionStatus,
    logContext: TRANSACTION_WAIT_LOG,
    txHash: hash
  }).then(async (isFinished) => {
    if (!isFinished) {
      console.warn(
        `${TRANSACTION_WAIT_LOG} transactionStatus timed out after on-chain receipt; continuing`,
        { txHash: hash }
      );
    }

    // Best effort: it is done either way, and only the page is a little behind.
    try {
      await onIndexed?.();
    } catch (error) {
      console.warn(`${TRANSACTION_WAIT_LOG} refresh failed`, error);
    }
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const isInTime = await Promise.race([
    settled.then(() => true),
    new Promise<false>((resolve) => {
      timer = setTimeout(() => resolve(false), patienceMs);
    })
  ]).finally(() => clearTimeout(timer));

  if (!isInTime) {
    settled.catch(onLateError);
  }
};
