import {
  INDEXER_POLL_INITIAL_DELAY_MS,
  INDEXER_POLL_MAX_DELAY_MS
} from "@/helpers/indexerPollBackoff";

type LensTransactionStatusOutcome = "failed" | "finished" | "pending";

interface LensTransactionStatusResult {
  failureReason?: string;
  outcome: LensTransactionStatusOutcome;
}

export type FetchLensTransactionStatus = (
  txHash: string
) => Promise<LensTransactionStatusResult>;

export class LensTransactionStatusFailedError extends Error {
  constructor(
    message: string,
    readonly reason?: string
  ) {
    super(message);
    this.name = "LensTransactionStatusFailedError";
  }
}

interface WaitForLensTransactionStatusFinishedOptions {
  deadlineMs: number;
  fetchTransactionStatus: FetchLensTransactionStatus;
  logContext?: string;
  txHash: string;
}

export const waitForLensTransactionStatusFinished = async ({
  deadlineMs,
  fetchTransactionStatus,
  logContext,
  txHash
}: WaitForLensTransactionStatusFinishedOptions): Promise<boolean> => {
  let delay = INDEXER_POLL_INITIAL_DELAY_MS;
  const startTime = Date.now();

  while (Date.now() < deadlineMs) {
    const result = await fetchTransactionStatus(txHash);

    if (result.outcome === "finished") {
      if (logContext) {
        console.info(`${logContext} transactionStatus finished`, {
          elapsedMs: Date.now() - startTime,
          txHash
        });
      }
      return true;
    }

    if (result.outcome === "failed") {
      throw new LensTransactionStatusFailedError(
        result.failureReason ?? "Transaction failed during indexing",
        result.failureReason
      );
    }

    const remainingMs = deadlineMs - Date.now();

    if (remainingMs <= 0) {
      break;
    }

    await new Promise((resolve) =>
      setTimeout(resolve, Math.min(delay, remainingMs))
    );
    delay = Math.min(delay * 2, INDEXER_POLL_MAX_DELAY_MS);
  }

  if (logContext) {
    console.debug(`${logContext} transactionStatus wait ended without finish`, {
      elapsedMs: Date.now() - startTime,
      txHash
    });
  }

  return false;
};
