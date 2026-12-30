import { useCallback } from "react";
import type { Hex } from "viem";
import errorToast from "@/helpers/errorToast";
import { INDEXER_POLL_TRANSACTION_STATUS_TIMEOUT_MS } from "@/helpers/indexerPollBackoff";
import {
  type FetchLensTransactionStatus,
  LensTransactionStatusFailedError
} from "@/helpers/publish/waitForLensTransactionStatusFinished";
import { settleTransaction } from "@/helpers/settleTransaction";
import { waitForOnChainTransactionReceipt } from "@/helpers/waitForOnChainTransactionReceipt";
import { useTransactionStatusLazyQuery } from "@/indexer/generated";

class TransactionWaitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TransactionWaitError";
  }
}

const toWaitError = (error: unknown): Error =>
  error instanceof LensTransactionStatusFailedError
    ? new TransactionWaitError(error.reason ?? error.message)
    : error instanceof Error
      ? error
      : new TransactionWaitError("Transaction confirmation failed");

type TransactionWaitProgressPhase = "confirming" | "indexing";

interface WaitForTransactionToCompleteOptions {
  /** What comes next is asked of Lens, which has to know the transaction. */
  needsIndex?: boolean;
  /**
   * Brings the page up to date once Lens shows the transaction. Lens can trail
   * the network by a minute: then this runs later, and nobody waits for it.
   */
  onIndexed?: () => unknown;
  onProgress?: (phase: TransactionWaitProgressPhase) => void;
}

/**
 * Waits for a transaction the way a reader understands "done": the network has
 * it. Lens gets a moment to show it as well, and no longer than that.
 */
const useWaitForTransactionToComplete = () => {
  const [getTransactionStatus] = useTransactionStatusLazyQuery({
    fetchPolicy: "no-cache"
  });

  const fetchTransactionStatus = useCallback<FetchLensTransactionStatus>(
    async (txHash) => {
      const { data } = await getTransactionStatus({
        variables: { request: { txHash } }
      });

      const status = data?.transactionStatus;

      if (status?.__typename === "FinishedTransactionStatus") {
        return { outcome: "finished" };
      }

      if (status?.__typename === "FailedTransactionStatus") {
        return { failureReason: status.reason, outcome: "failed" };
      }

      return { outcome: "pending" };
    },
    [getTransactionStatus]
  );

  const waitForTransactionToComplete = useCallback(
    async (
      hash: string,
      {
        needsIndex = false,
        onIndexed,
        onProgress
      }: WaitForTransactionToCompleteOptions = {}
    ) => {
      onProgress?.("confirming");

      try {
        await waitForOnChainTransactionReceipt(hash as Hex);
      } catch (error) {
        throw new TransactionWaitError(toWaitError(error).message);
      }

      onProgress?.("indexing");

      try {
        await settleTransaction({
          fetchTransactionStatus,
          hash,
          onIndexed,
          onLateError: (error) => errorToast(toWaitError(error)),
          ...(needsIndex
            ? { patienceMs: INDEXER_POLL_TRANSACTION_STATUS_TIMEOUT_MS }
            : {})
        });
      } catch (error) {
        throw toWaitError(error);
      }
    },
    [fetchTransactionStatus]
  );

  return waitForTransactionToComplete;
};

export default useWaitForTransactionToComplete;
