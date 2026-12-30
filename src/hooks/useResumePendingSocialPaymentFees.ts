import { useApolloClient } from "@apollo/client";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { getLazyLensPublicClient } from "@/helpers/lazyLensPublicClient";
import { useStableSocialPaymentBatchOnError } from "@/helpers/pendingSocialPaymentFee/feeBatchLockedError";
import { createResumePendingSocialPaymentFeeRunner } from "@/helpers/pendingSocialPaymentFee/resumePendingSocialPaymentFee";
import {
  isIndexerTimeoutExpired,
  shouldAutoResumePendingFee
} from "@/helpers/pendingSocialPaymentFee/shouldAutoResumePendingFee";
import { reportPublishIndexTiming } from "@/helpers/publish/reportPublishIndexTiming";
import {
  getPendingSocialPaymentFeesForAccount,
  setPendingSocialPaymentFeeFailureReason
} from "@/store/persisted/usePendingSocialPaymentFeeStore";
import useSocialPaymentPostActionBatch from "./useSocialPaymentPostActionBatch";

interface UseResumePendingSocialPaymentFeesOptions {
  enabled: boolean;
  lensAccountAddress?: `0x${string}`;
}

const useResumePendingSocialPaymentFees = ({
  enabled,
  lensAccountAddress
}: UseResumePendingSocialPaymentFeesOptions) => {
  const apolloClient = useApolloClient();
  const queryClient = useQueryClient();
  const stableOnError = useStableSocialPaymentBatchOnError();
  const executeSocialPaymentPostActionBatch = useSocialPaymentPostActionBatch({
    onError: stableOnError
  });

  const resumePendingFees = useCallback(async () => {
    if (!lensAccountAddress) {
      return;
    }

    const publicClient = await getLazyLensPublicClient();
    const runner = createResumePendingSocialPaymentFeeRunner({
      apolloClient,
      executeSocialPaymentPostActionBatch,
      publicClient,
      queryClient
    });

    const pendingRecords =
      getPendingSocialPaymentFeesForAccount(lensAccountAddress);
    const seenCoalesceKeys = new Set<string>();

    for (const record of pendingRecords) {
      const coalesceKey = record.createPostTxHash.toLowerCase();

      if (seenCoalesceKeys.has(coalesceKey)) {
        continue;
      }

      seenCoalesceKeys.add(coalesceKey);

      if (isIndexerTimeoutExpired(record)) {
        setPendingSocialPaymentFeeFailureReason(
          record.postId,
          "indexer_unknown"
        );
        reportPublishIndexTiming({
          elapsedMs: Date.now() - record.startedAt,
          hadReceiptPostId: true,
          outcome: "unknown"
        });
        continue;
      }

      if (!shouldAutoResumePendingFee(record)) {
        continue;
      }

      await runner.resumePendingRecord(record, {
        showToasts: false,
        skipIndexerPoll: record.failureReason === "indexer_timeout"
      });
    }
  }, [
    apolloClient,
    executeSocialPaymentPostActionBatch,
    lensAccountAddress,
    queryClient
  ]);

  useEffect(() => {
    if (!enabled || !lensAccountAddress) {
      return;
    }

    void resumePendingFees();
  }, [enabled, lensAccountAddress, resumePendingFees]);

  useEffect(() => {
    if (!enabled || !lensAccountAddress) {
      return;
    }

    const handleOnline = () => {
      void resumePendingFees();
    };

    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("online", handleOnline);
    };
  }, [enabled, lensAccountAddress, resumePendingFees]);
};

export default useResumePendingSocialPaymentFees;
