import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { type Address, createPublicClient } from "viem";
import { useConfig } from "wagmi";
import { CHAIN } from "@/data/chain";
import { ERRORS, WALLET_ERRORS } from "@/data/errors";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import getRpc from "@/helpers/getRpc";
import { invalidateSocialPaymentFeeCaches } from "@/helpers/invalidateSocialPaymentFeeCaches";
import { openLoginModal } from "@/helpers/openLoginModal";
import {
  createFeeBatchLockedError,
  isFeeBatchLockedError
} from "@/helpers/pendingSocialPaymentFee/feeBatchLockedError";
import { migratePendingFeeForIndexedPublication } from "@/helpers/pendingSocialPaymentFee/fetchIndexedPostForFeeResume";
import { resolveFeedAddressFromIndexedPost } from "@/helpers/pendingSocialPaymentFee/isIndexedPostSocialPaymentFeeSettled";
import type { PendingSocialPaymentFeeFailureReason } from "@/helpers/pendingSocialPaymentFee/pendingFeeFailureReason";
import {
  isSocialPaymentBatchSimulationError,
  isUnpayableSimulationError
} from "@/helpers/pendingSocialPaymentFee/simulateSocialPaymentBatch";
import { runGuardedSocialPaymentFeeBatch } from "@/helpers/pendingSocialPaymentFee/socialPaymentFeeBatchGuard";
import { replaceToastWithLoading } from "@/helpers/replaceToastWithSuccess";
import { isSocialPaymentFeeAlreadyExecutedError } from "@/helpers/sendSocialPaymentPostActionBatchTx";
import type { SocialPaymentActionType } from "@/helpers/socialPaymentActionTypes";
import {
  clearPendingFeeRollback,
  schedulePendingFeeRollback
} from "@/helpers/socialPaymentFeePendingRollback";
import { readSocialPaymentHubPostActionState } from "@/helpers/socialPaymentHubPostActionState";
import {
  getFeePipelineRetryActionLabel,
  showFeePipelineErrorToast,
  showFeePipelineWarningToast
} from "@/helpers/toast/showFeePipelineToast";
import { trackFunnel } from "@/helpers/trackFunnel";
import { primeWalletConnectionIfNeeded } from "@/helpers/walletConnectionResilience";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import type { PostQuery } from "@/indexer/generated";
import { fundModalStore } from "@/store/non-persisted/modal/useFundModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import {
  clearPendingSocialPaymentFeeWithAlias,
  markPendingSocialPaymentFeeAwaitingRetry,
  setPendingSocialPaymentFeeLastBatchTxHash,
  upsertPendingSocialPaymentFee
} from "@/store/persisted/usePendingSocialPaymentFeeStore";
import type { ApolloClientError } from "@/types/errors";
import useSocialPaymentPostActionBatch from "./useSocialPaymentPostActionBatch";

export type SocialPaymentFeePipelineOutcome =
  | { outcome: "completed" }
  | { outcome: "awaiting_user_retry" }
  | { outcome: "failed" };

const FEE_PIPELINE_ERR = "[Hey SocialPayment: publish fee pipeline]";

/** Short gap before the in-pipeline retry; the long backoff lives in the store. */
const FEE_PIPELINE_RETRY_DELAY_MS = 800;

const lensPublicClient = createPublicClient({
  chain: CHAIN,
  transport: getRpc()
});

const tFee = () => getStoredTranslator();

const getFeeRetryHint = () => tFee()("common.walletErrors.feeRetryHint");

const getWalletDisconnectedToast = () =>
  tFee()("common.walletErrors.socialPaymentDisconnected");

const getFeePipelineLoadingToast = () => tFee()("post.feePipeline.loading");

const isWalletDisconnectedError = (error: unknown): boolean =>
  error instanceof Error &&
  error.message === WALLET_ERRORS.NO_ACTIVE_CONNECTION;

const isInsufficientLensAccountBalanceError = (error: unknown): boolean =>
  error instanceof Error &&
  error.message === WALLET_ERRORS.INSUFFICIENT_LENS_ACCOUNT_BALANCE;

const isRecoverableWalletFeeError = (error: unknown): boolean => {
  if (!(error instanceof Error)) {
    return false;
  }
  return (
    error.message === WALLET_ERRORS.NO_ACTIVE_CONNECTION ||
    error.message === ERRORS.SignWallet
  );
};

const resolveFeePendingFailureReason = (
  batchError?: unknown
): PendingSocialPaymentFeeFailureReason => {
  if (batchError === undefined) {
    return "fee_retry_timeout";
  }

  if (isInsufficientLensAccountBalanceError(batchError)) {
    return "insufficient_balance";
  }

  if (
    batchError instanceof Error &&
    batchError.message === WALLET_ERRORS.SIGNLESS_SESSION_UNHEALTHY
  ) {
    return "signless_unhealthy";
  }

  if (isWalletDisconnectedError(batchError)) {
    return "wallet_disconnected";
  }

  return "batch_failed";
};

const formatErrorForLog = (error: unknown) => {
  if (error instanceof Error) {
    const cast = error as Error & {
      graphQLErrors?: ReadonlyArray<{ message: string }>;
      networkError?: unknown;
    };
    return {
      ...formatUnknownErrorForLog(error),
      graphQLErrors: cast.graphQLErrors?.map((g) => g.message),
      networkError: cast.networkError
    };
  }
  return { value: error };
};

export type IndexedPublicationForSocialPaymentFee = NonNullable<
  PostQuery["post"]
>;

const getPostSnapshotForHub = (
  indexedPost: IndexedPublicationForSocialPaymentFee
): { feed: { address?: string | null } | null } | undefined => {
  if (indexedPost.__typename === "Post") {
    return { feed: indexedPost.feed };
  }
  if (indexedPost.__typename === "Repost") {
    return { feed: indexedPost.repostOf.feed };
  }
  return undefined;
};

interface RunSocialPaymentFeePipelineArgs {
  action: SocialPaymentActionType;
  createPostTxHash: string;
  feeLabel: string;
  indexedPost: IndexedPublicationForSocialPaymentFee;
  onFeeSuccess: () => void | Promise<void>;
  originalAuthor?: Address;
  publicationContext: "createPost" | "repost";
  toastId: string | number;
  /** When true, fee runs after user success toast; no loading toasts on this id. */
  backgroundMode?: boolean;
  /** When true, terminal fee toasts are handled by publishToastOrchestrator. */
  orchestratedFeeToasts?: boolean;
}

interface UseSocialPaymentFeeAfterIndexedPostOptions {
  onError: (error: ApolloClientError) => void;
  onFeeAbandoned?: () => void;
  onFeeStepRetryable?: () => void;
}

const useSocialPaymentFeeAfterIndexedPost = ({
  onError,
  onFeeAbandoned,
  onFeeStepRetryable
}: UseSocialPaymentFeeAfterIndexedPostOptions) => {
  const config = useConfig();
  const queryClient = useQueryClient();
  const { currentAccount } = useAccountStore();
  const executeSocialPaymentPostActionBatch = useSocialPaymentPostActionBatch({
    onError: (err) => onError(err as ApolloClientError)
  });

  const runConfigureExecuteFee = useCallback(
    async (
      args: RunSocialPaymentFeePipelineArgs
    ): Promise<SocialPaymentFeePipelineOutcome> => {
      const {
        action,
        createPostTxHash,
        feeLabel,
        indexedPost,
        onFeeSuccess,
        originalAuthor,
        publicationContext,
        toastId,
        backgroundMode = false,
        orchestratedFeeToasts = false
      } = args;

      const postId = String(indexedPost.id);
      migratePendingFeeForIndexedPublication(createPostTxHash, postId);
      const postSnapshot = getPostSnapshotForHub(indexedPost);
      const lensAccountAddress = currentAccount?.address;

      if (!lensAccountAddress) {
        onError({
          message: ERRORS.SignWallet,
          name: "SocialPaymentBatch"
        } as ApolloClientError);
        return { outcome: "failed" as const };
      }

      const persistPendingFee = (status: "processing" | "awaiting_retry") => {
        upsertPendingSocialPaymentFee({
          action,
          createPostTxHash,
          feedAddress:
            resolveFeedAddressFromIndexedPost(indexedPost) ??
            (typeof postSnapshot?.feed?.address === "string"
              ? (postSnapshot.feed.address as Address)
              : undefined),
          feeLabel,
          lensAccountAddress,
          originalAuthor,
          postId,
          publicationContext,
          status
        });
      };

      const markPublicationFeePending = (
        reason: string,
        batchError?: unknown
      ) => {
        console.warn(`${FEE_PIPELINE_ERR} fee pending`, {
          postId,
          reason,
          ...(batchError !== undefined
            ? formatErrorForLog(batchError)
            : undefined)
        });

        persistPendingFee("awaiting_retry");
        markPendingSocialPaymentFeeAwaitingRetry(
          postId,
          resolveFeePendingFailureReason(batchError)
        );

        if (!backgroundMode && !orchestratedFeeToasts) {
          if (batchError !== undefined) {
            const walletDisconnected = isWalletDisconnectedError(batchError);
            showFeePipelineErrorToast(
              walletDisconnected
                ? getWalletDisconnectedToast()
                : tFee()("post.feePipeline.feeNotPaid"),
              { duration: walletDisconnected ? 10000 : 8000, id: toastId }
            );
            if (walletDisconnected) {
              openLoginModal();
            }
          } else {
            showFeePipelineWarningToast(
              tFee()("post.feePipeline.feeStillPending"),
              {
                duration: 10000,
                id: toastId
              }
            );
          }
        }

        onFeeStepRetryable?.();
        onFeeAbandoned?.();
      };

      const scheduleRetryTimeoutReminder = () => {
        schedulePendingFeeRollback(postId, () => {
          markPublicationFeePending("fee retry timeout");
        });
      };

      const finalizeBatchFailure = async (batchError: unknown) => {
        console.error(
          `${FEE_PIPELINE_ERR} Step 3/3 FAILED — configure + execute batch`,
          {
            actionType: feeLabel,
            createPostTxHash,
            postId,
            ...formatErrorForLog(batchError)
          }
        );

        // A sponsored retry can land after the batch already went through, so
        // the failure itself is the only signal that the fee is settled.
        if (isUnpayableSimulationError(batchError)) {
          await finishFeeAsUnpayable(
            isSocialPaymentBatchSimulationError(batchError)
              ? batchError.revertLabel
              : "post_tree_missing"
          );
          return;
        }

        if (await didFeeSettleOnHubAfterFailure()) {
          await finishFeeAsPaid("hub_executed_after_failure");
          return;
        }

        clearPendingFeeRollback(postId);
        markPublicationFeePending(
          `social payment batch failed after ${publicationContext}`,
          batchError
        );
      };

      const didFeeSettleOnHubAfterFailure = async (): Promise<boolean> => {
        const feedAddress = resolveFeedAddressFromIndexedPost(indexedPost);

        if (!feedAddress) {
          return false;
        }

        try {
          const hubState = await readSocialPaymentHubPostActionState(
            lensPublicClient,
            feedAddress,
            BigInt(postId)
          );

          return hubState.executed;
        } catch (error) {
          console.warn(`${FEE_PIPELINE_ERR} hub re-check failed`, {
            postId,
            ...formatErrorForLog(error)
          });
          return false;
        }
      };

      const finishFeeAsPaid = async (reason: string) => {
        console.info(
          `${FEE_PIPELINE_ERR} fee already settled on-chain, skipping batch`,
          { postId, reason }
        );
        clearPendingFeeRollback(postId);
        await invalidateSocialPaymentFeeCaches(queryClient);
        clearPendingSocialPaymentFeeWithAlias(postId);
        await onFeeSuccess();
      };

      const finishFeeAsUnpayable = async (reason: string) => {
        console.warn(
          `${FEE_PIPELINE_ERR} fee can never settle on-chain — dropping pending fee`,
          { postId, reason }
        );
        clearPendingFeeRollback(postId);
        await invalidateSocialPaymentFeeCaches(queryClient);
        clearPendingSocialPaymentFeeWithAlias(postId);

        if (!orchestratedFeeToasts) {
          showFeePipelineWarningToast(tFee()("post.feePipeline.feeUnpayable"), {
            duration: 10000,
            id: toastId
          });
        }

        await onFeeSuccess();
      };

      const tryBatchFee = async (options?: { pollBeforeSend?: boolean }) => {
        const guardResult = await runGuardedSocialPaymentFeeBatch({
          action,
          indexedPost,
          lensAccountAddress,
          logContext: publicationContext,
          pollBeforeSend: options?.pollBeforeSend ?? false,
          postId,
          publicClient: lensPublicClient,
          queryClient,
          sendBatch: ({ executeOnly }) =>
            executeSocialPaymentPostActionBatch({
              action,
              executeOnly,
              onTransactionSubmitted: (hash) => {
                setPendingSocialPaymentFeeLastBatchTxHash(postId, hash);
              },
              originalAuthor,
              post: postSnapshot,
              postId: indexedPost.id
            })
        });

        if (guardResult.status === "locked") {
          console.info(`${FEE_PIPELINE_ERR} batch skipped — lock held`, {
            postId
          });
          throw createFeeBatchLockedError();
        }

        if (guardResult.status === "already_paid") {
          await finishFeeAsPaid(guardResult.reason);
          return;
        }

        if (guardResult.status === "unpayable") {
          await finishFeeAsUnpayable(guardResult.reason);
          return;
        }

        clearPendingFeeRollback(postId);
        await invalidateSocialPaymentFeeCaches(queryClient);
        clearPendingSocialPaymentFeeWithAlias(postId);
        await onFeeSuccess();
      };

      const runManualRetryAfterInsufficientBalance = async () => {
        try {
          replaceToastWithLoading(toastId, getFeePipelineLoadingToast());
          await tryBatchFee({ pollBeforeSend: true });
        } catch (error) {
          if (isInsufficientLensAccountBalanceError(error)) {
            showInsufficientBalanceRetryToast();
            return;
          }
          if (
            isSocialPaymentFeeAlreadyExecutedError(error) &&
            (await didFeeSettleOnHubAfterFailure())
          ) {
            await finishFeeAsPaid("hub_executed_error");
            return;
          }
          await finalizeBatchFailure(error);
        }
      };

      const showInsufficientBalanceRetryToast = () => {
        onFeeStepRetryable?.();
        persistPendingFee("awaiting_retry");
        markPendingSocialPaymentFeeAwaitingRetry(
          postId,
          "insufficient_balance"
        );
        scheduleRetryTimeoutReminder();
        fundModalStore.getState().setPendingDepositSuccess(() => {
          void runManualRetryAfterInsufficientBalance();
        });

        if (!orchestratedFeeToasts) {
          showFeePipelineErrorToast(
            tFee()("premium.insufficientLensAccountBalance"),
            {
              action: {
                label: getFeePipelineRetryActionLabel(),
                onClick: () => {
                  void runManualRetryAfterInsufficientBalance();
                }
              },
              duration: 60000,
              id: toastId
            }
          );
        }
      };

      let lastError: unknown;

      persistPendingFee("processing");

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          if (attempt > 0) {
            await new Promise((resolve) =>
              window.setTimeout(resolve, FEE_PIPELINE_RETRY_DELAY_MS * attempt)
            );
            await primeWalletConnectionIfNeeded(
              config,
              currentAccount?.address
            ).catch(() => {});
          }
          if (!backgroundMode) {
            replaceToastWithLoading(toastId, getFeePipelineLoadingToast());
          }
          await tryBatchFee({ pollBeforeSend: attempt > 0 });
          return { outcome: "completed" as const };
        } catch (error) {
          lastError = error;
          if (isFeeBatchLockedError(error)) {
            await new Promise((resolve) => window.setTimeout(resolve, 400));
            continue;
          }
          if (isInsufficientLensAccountBalanceError(error)) {
            trackFunnel("fee_blocked", { action: "other" });
            showInsufficientBalanceRetryToast();
            return { outcome: "awaiting_user_retry" as const };
          }
          if (
            isSocialPaymentFeeAlreadyExecutedError(error) &&
            (await didFeeSettleOnHubAfterFailure())
          ) {
            await finishFeeAsPaid("hub_executed_error");
            return { outcome: "completed" as const };
          }
          if (!isRecoverableWalletFeeError(error)) {
            await finalizeBatchFailure(error);
            return { outcome: "awaiting_user_retry" as const };
          }
          if (attempt >= 1) {
            break;
          }
        }
      }

      if (isFeeBatchLockedError(lastError)) {
        onFeeStepRetryable?.();
        markPendingSocialPaymentFeeAwaitingRetry(postId, "batch_failed");
        scheduleRetryTimeoutReminder();
        return { outcome: "awaiting_user_retry" as const };
      }

      if (isInsufficientLensAccountBalanceError(lastError)) {
        showInsufficientBalanceRetryToast();
        return { outcome: "awaiting_user_retry" as const };
      }

      if (
        isSocialPaymentFeeAlreadyExecutedError(lastError) &&
        (await didFeeSettleOnHubAfterFailure())
      ) {
        await finishFeeAsPaid("hub_executed_error");
        return { outcome: "completed" as const };
      }

      if (!isRecoverableWalletFeeError(lastError)) {
        await finalizeBatchFailure(lastError);
        return { outcome: "awaiting_user_retry" as const };
      }

      onFeeStepRetryable?.();
      markPendingSocialPaymentFeeAwaitingRetry(
        postId,
        isRecoverableWalletFeeError(lastError)
          ? "wallet_disconnected"
          : "batch_failed"
      );
      scheduleRetryTimeoutReminder();

      const runManualRetry = async () => {
        try {
          if (!backgroundMode) {
            replaceToastWithLoading(toastId, getFeePipelineLoadingToast());
          }
          await primeWalletConnectionIfNeeded(
            config,
            currentAccount?.address
          ).catch(() => {});
          await tryBatchFee({ pollBeforeSend: true });
        } catch (error) {
          if (isInsufficientLensAccountBalanceError(error)) {
            showInsufficientBalanceRetryToast();
            return;
          }
          if (
            isSocialPaymentFeeAlreadyExecutedError(error) &&
            (await didFeeSettleOnHubAfterFailure())
          ) {
            await finishFeeAsPaid("hub_executed_error");
            return;
          }
          await finalizeBatchFailure(error);
        }
      };

      if (!backgroundMode && !orchestratedFeeToasts) {
        showFeePipelineErrorToast(getWalletDisconnectedToast(), {
          action: {
            label: getFeePipelineRetryActionLabel(),
            onClick: () => {
              void runManualRetry();
            }
          },
          description: getFeeRetryHint(),
          duration: 60000,
          id: toastId
        });
      }

      return { outcome: "awaiting_user_retry" as const };
    },
    [
      config,
      currentAccount?.address,
      executeSocialPaymentPostActionBatch,
      onError,
      onFeeAbandoned,
      onFeeStepRetryable,
      queryClient
    ]
  );

  return { runConfigureExecuteFee };
};

export default useSocialPaymentFeeAfterIndexedPost;
