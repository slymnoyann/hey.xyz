import type { ApolloClient } from "@apollo/client";
import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Address, Hash, PublicClient } from "viem";
import { ERRORS, WALLET_ERRORS } from "@/data/errors";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import { invalidateSocialPaymentFeeCaches } from "@/helpers/invalidateSocialPaymentFeeCaches";
import {
  coalescePendingFeeResume,
  resolvePendingFeeResumeCoalesceKey
} from "@/helpers/pendingSocialPaymentFee/coalescePendingFeeResume";
import {
  fetchIndexedPostForFeeResume,
  pollIndexedPostForFeeResume,
  resolveCanonicalPublicationIdForFee,
  resolveOriginalAuthorForFeeBatch,
  syncPendingFeeRecordToCanonicalPostId,
  validateIndexedPostForFeeResume
} from "@/helpers/pendingSocialPaymentFee/fetchIndexedPostForFeeResume";
import type { PendingSocialPaymentFeeFailureReason } from "@/helpers/pendingSocialPaymentFee/pendingFeeFailureReason";
import { isUnpayableSimulationError } from "@/helpers/pendingSocialPaymentFee/simulateSocialPaymentBatch";
import { runGuardedSocialPaymentFeeBatch } from "@/helpers/pendingSocialPaymentFee/socialPaymentFeeBatchGuard";
import type { SocialPaymentFeeUnpayableReason } from "@/helpers/pendingSocialPaymentFee/unpayableSocialPaymentFee";
import { notifyPublishRecoveryFailedByTx } from "@/helpers/publish/publishRecovery";
import { reportPublishIndexTiming } from "@/helpers/publish/reportPublishIndexTiming";
import { isSocialPaymentFeeAlreadyExecutedError } from "@/helpers/sendSocialPaymentPostActionBatchTx";
import type { SocialPaymentActionType } from "@/helpers/socialPaymentActionTypes";
import { readSocialPaymentHubPostActionState } from "@/helpers/socialPaymentHubPostActionState";
import {
  getFeePipelineRetryActionLabel,
  showFeePipelineErrorToast,
  showFeePipelineWarningToast
} from "@/helpers/toast/showFeePipelineToast";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import type { PostQuery } from "@/indexer/generated";
import { TransactionStatusDocument } from "@/indexer/generated";
import { fundModalStore } from "@/store/non-persisted/modal/useFundModalStore";
import type { PendingSocialPaymentFeeRecord } from "@/store/persisted/usePendingSocialPaymentFeeStore";
import {
  clearPendingSocialPaymentFeeWithAlias,
  markPendingSocialPaymentFeeAwaitingRetry,
  setPendingSocialPaymentFeeLastBatchTxHash
} from "@/store/persisted/usePendingSocialPaymentFeeStore";

const RESUME_LOG = "[Hey SocialPayment: resume pending fee]";
const RESUME_INSUFFICIENT_BALANCE_TOAST_ID =
  "pending-social-payment-fee-insufficient-balance";
const RESUME_PROGRESS_TOAST_ID = "pending-social-payment-fee-progress";

type IndexedPost = NonNullable<PostQuery["post"]>;

type ResumePendingSocialPaymentFeeResult =
  | { status: "completed" }
  | { status: "already_paid" }
  | { status: "unpayable"; reason: SocialPaymentFeeUnpayableReason }
  | { status: "locked" }
  | { status: "post_not_found" }
  | { status: "failed"; failureReason: PendingSocialPaymentFeeFailureReason };

interface PostSnapshotForHubBatch {
  feed?: { address?: string | null } | null;
}

interface ResumePendingSocialPaymentFeeDeps {
  apolloClient: ApolloClient<unknown>;
  executeSocialPaymentPostActionBatch: (options: {
    action: SocialPaymentActionType;
    executeOnly?: boolean;
    onTransactionSubmitted?: (hash: Hash) => void;
    originalAuthor?: Address;
    post?: PostSnapshotForHubBatch | null;
    postId: string;
  }) => Promise<Hash>;
  publicClient: PublicClient;
  queryClient: QueryClient;
}

interface ResumePendingSocialPaymentFeeOptions {
  indexerPollTimeout?: number;
  showToasts?: boolean;
  skipIndexerPoll?: boolean;
}

const getPostSnapshotForHub = (indexedPost: IndexedPost) => {
  if (indexedPost.__typename === "Post") {
    return { feed: indexedPost.feed };
  }

  if (indexedPost.__typename === "Repost") {
    return { feed: indexedPost.repostOf.feed };
  }

  return undefined;
};

const readPublishTransactionFailed = async (
  apolloClient: ApolloClient<unknown>,
  txHash: string
): Promise<boolean> => {
  try {
    const { data } = await apolloClient.query({
      fetchPolicy: "network-only",
      query: TransactionStatusDocument,
      variables: { request: { txHash } }
    });

    return data?.transactionStatus?.__typename === "FailedTransactionStatus";
  } catch {
    return false;
  }
};

const resolveFailureReason = (
  error: unknown
): PendingSocialPaymentFeeFailureReason => {
  if (!(error instanceof Error)) {
    return "batch_failed";
  }

  if (error.message === WALLET_ERRORS.INSUFFICIENT_LENS_ACCOUNT_BALANCE) {
    return "insufficient_balance";
  }

  if (error.message === WALLET_ERRORS.SIGNLESS_SESSION_UNHEALTHY) {
    return "signless_unhealthy";
  }

  if (
    error.message === WALLET_ERRORS.NO_ACTIVE_CONNECTION ||
    error.message === ERRORS.SignWallet
  ) {
    return "wallet_disconnected";
  }

  return "batch_failed";
};

export const createResumePendingSocialPaymentFeeRunner = (
  deps: ResumePendingSocialPaymentFeeDeps
) => {
  const resumePendingRecordInner = async (
    record: PendingSocialPaymentFeeRecord,
    options: ResumePendingSocialPaymentFeeOptions = {}
  ): Promise<ResumePendingSocialPaymentFeeResult> => {
    const {
      showToasts = true,
      skipIndexerPoll = false,
      indexerPollTimeout
    } = options;
    const t = getStoredTranslator();

    if (showToasts) {
      toast.loading(t("post.feePipeline.resumeInProgress"), {
        id: RESUME_PROGRESS_TOAST_ID
      });
    }

    let canonicalPostId = record.postId;
    let activeRecord: PendingSocialPaymentFeeRecord = record;

    try {
      if (Date.now() > record.expiresAt) {
        markPendingSocialPaymentFeeAwaitingRetry(
          record.postId,
          record.failureReason ?? "fee_retry_timeout"
        );
      }

      let lookup = await fetchIndexedPostForFeeResume(
        deps.apolloClient,
        record
      );

      if (!lookup.post && !skipIndexerPoll) {
        lookup = await pollIndexedPostForFeeResume(
          deps.apolloClient,
          record,
          indexerPollTimeout
        );
      }

      canonicalPostId = resolveCanonicalPublicationIdForFee(
        lookup.post,
        record.postId
      );
      activeRecord =
        lookup.post !== null
          ? syncPendingFeeRecordToCanonicalPostId(record, canonicalPostId)
          : record;

      if (!lookup.post) {
        const indexingFailed = await readPublishTransactionFailed(
          deps.apolloClient,
          record.createPostTxHash
        );

        if (indexingFailed) {
          reportPublishIndexTiming({
            elapsedMs: Date.now() - record.startedAt,
            hadReceiptPostId: true,
            outcome: "failed"
          });
          clearPendingSocialPaymentFeeWithAlias(activeRecord.postId);
          notifyPublishRecoveryFailedByTx(record.createPostTxHash);
          return { failureReason: "indexer_timeout", status: "failed" };
        }

        console.info(`${RESUME_LOG} post not indexed yet; skipping fee batch`, {
          graphQLErrorMessages: lookup.graphQLErrorMessages,
          lookupSource: lookup.source,
          postId: record.postId
        });
        markPendingSocialPaymentFeeAwaitingRetry(
          activeRecord.postId,
          "indexer_timeout"
        );
        if (showToasts) {
          toast.dismiss(RESUME_PROGRESS_TOAST_ID);
          showFeePipelineWarningToast(t("post.feePipeline.indexerNotReady"));
        }
        return { status: "post_not_found" };
      }

      const indexedPost = lookup.post;

      if (
        lookup.post !== null &&
        canonicalPostId.toLowerCase() !== record.postId.toLowerCase()
      ) {
        console.info(`${RESUME_LOG} migrated pending fee to canonical postId`, {
          canonicalPostId,
          heyReceiptPostId: activeRecord.heyReceiptPostId ?? record.postId,
          lookupSource: lookup.source,
          pendingPostId: record.postId
        });
      }

      const validation = validateIndexedPostForFeeResume(
        indexedPost,
        activeRecord
      );

      if (!validation.valid) {
        console.warn(`${RESUME_LOG} indexed post missing fee prerequisites`, {
          postId: record.postId,
          reason: validation.reason,
          source: lookup.source,
          typename: indexedPost.__typename
        });
      }

      const originalAuthor = resolveOriginalAuthorForFeeBatch(
        indexedPost,
        activeRecord.action,
        activeRecord.originalAuthor,
        activeRecord.lensAccountAddress
      );

      console.info(`${RESUME_LOG} resume context`, {
        canonicalPostId,
        feedAddress:
          validation.feedAddress ??
          activeRecord.feedAddress ??
          getPostSnapshotForHub(indexedPost)?.feed?.address,
        heyReceiptPostId: activeRecord.heyReceiptPostId,
        lookupSource: lookup.source,
        originalAuthor,
        pendingOriginalAuthor: activeRecord.originalAuthor,
        typename: indexedPost.__typename
      });

      const guardResult = await runGuardedSocialPaymentFeeBatch({
        action: activeRecord.action,
        indexedPost,
        lensAccountAddress: activeRecord.lensAccountAddress,
        logContext: "resume",
        pollBeforeSend: true,
        postId: canonicalPostId,
        publicClient: deps.publicClient,
        queryClient: deps.queryClient,
        sendBatch: ({ executeOnly }) =>
          deps.executeSocialPaymentPostActionBatch({
            action: activeRecord.action,
            executeOnly,
            onTransactionSubmitted: (hash) => {
              setPendingSocialPaymentFeeLastBatchTxHash(canonicalPostId, hash);
            },
            originalAuthor,
            post: getPostSnapshotForHub(indexedPost),
            postId: canonicalPostId
          })
      });

      if (guardResult.status === "locked") {
        if (showToasts) {
          toast.dismiss(RESUME_PROGRESS_TOAST_ID);
        }
        return { status: "locked" };
      }

      if (guardResult.status === "already_paid") {
        clearPendingSocialPaymentFeeWithAlias(canonicalPostId);
        if (showToasts) {
          toast.dismiss(RESUME_PROGRESS_TOAST_ID);
          toast.success(t("post.feePipeline.resumeAlreadyPaid"));
        }
        return { status: "already_paid" };
      }

      if (guardResult.status === "unpayable") {
        console.warn(
          `${RESUME_LOG} fee can never settle on-chain; dropping pending record`,
          {
            canonicalPostId,
            pendingPostId: record.postId,
            reason: guardResult.reason
          }
        );
        await invalidateSocialPaymentFeeCaches(deps.queryClient);
        clearPendingSocialPaymentFeeWithAlias(canonicalPostId);

        if (showToasts) {
          toast.dismiss(RESUME_PROGRESS_TOAST_ID);
          showFeePipelineWarningToast(t("post.feePipeline.feeUnpayable"), {
            duration: 10000
          });
        }

        return { reason: guardResult.reason, status: "unpayable" };
      }

      await invalidateSocialPaymentFeeCaches(deps.queryClient);
      clearPendingSocialPaymentFeeWithAlias(canonicalPostId);

      if (showToasts) {
        toast.dismiss(RESUME_PROGRESS_TOAST_ID);
        toast.success(t("post.feePipeline.resumeSuccess"));
      }

      return { status: "completed" };
    } catch (error) {
      if (isUnpayableSimulationError(error)) {
        console.warn(
          `${RESUME_LOG} simulation proved the fee is not owed; clearing pending`,
          {
            canonicalPostId,
            pendingPostId: record.postId,
            ...formatUnknownErrorForLog(error)
          }
        );
        await invalidateSocialPaymentFeeCaches(deps.queryClient);
        clearPendingSocialPaymentFeeWithAlias(canonicalPostId);

        if (showToasts) {
          toast.dismiss(RESUME_PROGRESS_TOAST_ID);
          showFeePipelineWarningToast(t("post.feePipeline.feeUnpayable"), {
            duration: 10000
          });
        }

        return { reason: "post_tree_missing", status: "unpayable" };
      }

      if (isSocialPaymentFeeAlreadyExecutedError(error)) {
        let executedOnHub = false;

        if (activeRecord.feedAddress) {
          try {
            const hubState = await readSocialPaymentHubPostActionState(
              deps.publicClient,
              activeRecord.feedAddress,
              BigInt(canonicalPostId)
            );
            executedOnHub = hubState.executed;
          } catch {
            executedOnHub = false;
          }
        }

        if (executedOnHub) {
          console.info(
            `${RESUME_LOG} fee already executed on hub; clearing pending`,
            {
              canonicalPostId,
              heyReceiptPostId: activeRecord.heyReceiptPostId,
              pendingPostId: record.postId
            }
          );
          await invalidateSocialPaymentFeeCaches(deps.queryClient);
          clearPendingSocialPaymentFeeWithAlias(canonicalPostId);

          if (showToasts) {
            toast.dismiss(RESUME_PROGRESS_TOAST_ID);
            toast.success(t("post.feePipeline.resumeAlreadyPaid"));
          }

          return { status: "already_paid" };
        }
        console.warn(
          `${RESUME_LOG} already-executed revert without a hub execute log`,
          { canonicalPostId, pendingPostId: record.postId }
        );
      }

      console.error(`${RESUME_LOG} resume failed`, {
        canonicalPostId,
        heyReceiptPostId: activeRecord.heyReceiptPostId,
        pendingPostId: record.postId,
        ...formatUnknownErrorForLog(error)
      });

      const failureReason = resolveFailureReason(error);
      markPendingSocialPaymentFeeAwaitingRetry(canonicalPostId, failureReason);

      if (showToasts) {
        toast.dismiss(RESUME_PROGRESS_TOAST_ID);
      }

      if (failureReason === "insufficient_balance") {
        fundModalStore.getState().setPendingDepositSuccess(async () => {
          await resumePendingRecord(activeRecord, options);
        });

        if (showToasts) {
          showFeePipelineErrorToast(
            t("premium.insufficientLensAccountBalance"),
            {
              action: {
                label: getFeePipelineRetryActionLabel(),
                onClick: () => {
                  void resumePendingRecord(activeRecord, options);
                }
              },
              duration: 60000,
              id: RESUME_INSUFFICIENT_BALANCE_TOAST_ID
            }
          );
        }

        return { failureReason, status: "failed" };
      }

      if (failureReason === "signless_unhealthy" && showToasts) {
        showFeePipelineErrorToast(t("post.feePipeline.pendingSignlessRepair"), {
          duration: 10000
        });
        return { failureReason, status: "failed" };
      }

      if (showToasts) {
        showFeePipelineErrorToast(t("post.feePipeline.resumeFailed"), {
          action: {
            label: getFeePipelineRetryActionLabel(),
            onClick: () => {
              void resumePendingRecord(activeRecord, options);
            }
          },
          duration: 60000,
          id: RESUME_PROGRESS_TOAST_ID
        });
      }

      return { failureReason, status: "failed" };
    }
  };

  const resumePendingRecord = (
    record: PendingSocialPaymentFeeRecord,
    options: ResumePendingSocialPaymentFeeOptions = {}
  ): Promise<ResumePendingSocialPaymentFeeResult> => {
    const coalesceKey = resolvePendingFeeResumeCoalesceKey(record);

    return coalescePendingFeeResume(coalesceKey, () =>
      resumePendingRecordInner(record, options)
    );
  };

  return { resumePendingRecord };
};

export { markPendingFeesUserAbandoned } from "@/helpers/pendingSocialPaymentFee/markPendingFeesUserAbandoned";
