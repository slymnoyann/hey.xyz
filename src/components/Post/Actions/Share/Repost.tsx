import { useApolloClient } from "@apollo/client";
import { MenuItem } from "@headlessui/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useMemo,
  useRef
} from "react";
import { type Address, isAddress } from "viem";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import { AccountFeedType } from "@/data/enums";
import { ERRORS } from "@/data/errors";
import { buildPostAuthIntent } from "@/helpers/buildGuestAuthIntent";
import cn from "@/helpers/cn";
import { resolveCreatePostAuthorFromLensTransactionDetail } from "@/helpers/decodeCreatePostAuthorFromLensTx";
import errorToast from "@/helpers/errorToast";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import { hapticSuccess } from "@/helpers/haptics";
import { PUBLISH_DELAY_NOTICE_MS } from "@/helpers/indexerPollBackoff";
import { openLoginModal } from "@/helpers/openLoginModal";
import {
  revertPostOperationOptimisticFlag,
  setPostOperationOptimisticFlag
} from "@/helpers/optimisticPostOperationsInCache";
import { finalizeOptimisticRepostPublish } from "@/helpers/optimisticShareStatActions";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import { buildIndexedPostStubForSocialPaymentFee } from "@/helpers/publish/buildIndexedPostStubForSocialPaymentFee";
import { evictPublicationFromCache } from "@/helpers/publish/evictPublicationFromCache";
import type { PublishReceiptMetadata } from "@/helpers/publish/extractPostIdFromPublishReceipt";
import {
  createPublishIndexedPostFetchers,
  runPublishAfterBroadcast
} from "@/helpers/publish/finalizePublishAfterReceipt";
import { registerPublishFeePending } from "@/helpers/publish/registerPublishFeePending";
import { resolveIndexedPublicationSlug } from "@/helpers/publish/resolveIndexedPublicationSlug";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { SocialPaymentActionType } from "@/helpers/socialPaymentActionTypes";
import { resolveSocialPaymentPayoutAuthorForPayer } from "@/helpers/socialPaymentPostRule";
import {
  canMergePostRulePrepayIntoLensTransaction,
  mergePostRulePaymentIntoLensTransactionRequest
} from "@/helpers/socialPaymentPostRuleAtomicTx";
import { shouldSkipPublishActionHubFeeForTargetPost } from "@/helpers/socialPaymentPublishActionHubFee";
import {
  DAILY_HP_CLAIM_QUERY_KEY,
  requestDailyHpClaimRefresh
} from "@/helpers/supabase/dailyHpClaim";
import {
  attachPublishPostId,
  beginPublishSubmitting,
  completePublishToast,
  dismissPublishDelayNotice,
  dismissPublishToast,
  failPublishToast,
  getPublishToastId,
  PUBLISH_INFLIGHT_TOAST_ID,
  settlePublishInflight,
  showPublishConfirmedToast,
  showPublishDelayNoticeForIndexer
} from "@/helpers/toast/publishToastOrchestrator";
import { useLocale } from "@/hooks/useLocale";
import useSocialPaymentFeeAfterIndexedPost, {
  type IndexedPublicationForSocialPaymentFee
} from "@/hooks/useSocialPaymentFeeAfterIndexedPost";
import useSocialPaymentPostRulePrepay, {
  resolveVerifiedPostRulePlan,
  type SocialPaymentPostRulePrepayOutcome
} from "@/hooks/useSocialPaymentPostRulePrepay";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import {
  type PostFragment,
  type RepostMutation,
  type RepostMutationVariables,
  usePostLazyQuery,
  useRepostMutation
} from "@/indexer/generated";
import { bumpAccountFeedSoftRefresh } from "@/store/non-persisted/account/useAccountFeedManualRefreshStore";
import { useOptimisticShareStatStore } from "@/store/non-persisted/post/useOptimisticShareStatStore";
import {
  addPendingPublication,
  removePendingPublication,
  setPendingPublicationPostId
} from "@/store/non-persisted/post/usePendingPublicationsStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { clearPendingSocialPaymentFeeWithAlias } from "@/store/persisted/usePendingSocialPaymentFeeStore";
import type { ApolloClientError } from "@/types/errors";

const REPOST_LOG = "[Hey Repost]";

type PostRulePlan = Extract<
  SocialPaymentPostRulePrepayOutcome,
  { kind: "postRule" }
>;

interface RepostProps {
  isSubmitting: boolean;
  post: PostFragment;
  setIsSubmitting: Dispatch<SetStateAction<boolean>>;
}

const Repost = ({ isSubmitting, post, setIsSubmitting }: RepostProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const hasReposted =
    post.operations?.hasReposted.optimistic ||
    post.operations?.hasReposted.onChain;
  const apolloClient = useApolloClient();
  const queryClient = useQueryClient();
  const { cache } = apolloClient;
  const refreshDailyHpClaim = useCallback(() => {
    requestDailyHpClaimRefresh();
    void queryClient.invalidateQueries({
      queryKey: [DAILY_HP_CLAIM_QUERY_KEY]
    });
  }, [queryClient]);
  const { bumpOptimisticRepost, revertOptimisticRepost } =
    useOptimisticShareStatStore();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const [getPost] = usePostLazyQuery({
    fetchPolicy: "network-only"
  });

  const publishIndexedPostFetchers = useMemo(
    () => createPublishIndexedPostFetchers(getPost, REPOST_LOG, apolloClient),
    [apolloClient, getPost]
  );

  const buildRepostStubFromReceiptPostId = useCallback(
    (postId: string, _receiptMetadata: PublishReceiptMetadata) =>
      buildIndexedPostStubForSocialPaymentFee({
        context: "repost",
        postId,
        targetPost: post
      }) as PostFragment,
    [post]
  );
  const usedPostRulePrepayRef = useRef(false);
  const postRulePlanRef = useRef<PostRulePlan | null>(null);
  /** `hasPrepaid` read started alongside the repost mutation. */
  const postRulePlanHydrationRef =
    useRef<Promise<SocialPaymentPostRulePrepayOutcome> | null>(null);
  const postRuleMutationVariablesRef = useRef<RepostMutationVariables | null>(
    null
  );
  const repostProgressToastIdRef = useRef<string | number | null>(null);
  /** Instant "You reposted" feed card for this attempt. */
  const pendingPublicationIdRef = useRef<string | null>(null);
  const repostFeeAttemptedRef = useRef(false);
  const repostFeeQueuedRef = useRef(false);
  const chainConfirmedRef = useRef(false);
  const publishToastSettledRef = useRef(false);
  const publishNoticeTimerRef = useRef<number | null>(null);
  const suppressPostRuleOnCompletedRef = useRef(false);
  const onRepostMutationCompletedRef = useRef<
    (repostResult: RepostMutation["repost"]) => Promise<void>
  >(async () => undefined);

  const applyOptimisticRepost = useCallback(() => {
    bumpOptimisticRepost(
      post.id,
      sanitizePostStatCount(post.stats?.reposts ?? 0)
    );
    setPostOperationOptimisticFlag(cache, post.operations, "hasReposted", true);
  }, [
    bumpOptimisticRepost,
    cache,
    post.id,
    post.operations,
    post.stats?.reposts
  ]);

  const revertOptimisticRepostState = useCallback(() => {
    removePendingPublication(pendingPublicationIdRef.current);
    pendingPublicationIdRef.current = null;
    revertOptimisticRepost(post.id);
    revertPostOperationOptimisticFlag(cache, post.operations, "hasReposted");
  }, [cache, post.id, post.operations, revertOptimisticRepost]);

  const updateCache = () => {
    finalizeOptimisticRepostPublish(cache, post);
  };

  const onError = useCallback(
    (error: ApolloClientError) => {
      revertOptimisticRepostState();
      setIsSubmitting(false);
      errorToast(error);
    },
    [revertOptimisticRepostState, setIsSubmitting]
  );

  const { runConfigureExecuteFee } = useSocialPaymentFeeAfterIndexedPost({
    onError,
    onFeeAbandoned: () => setIsSubmitting(false),
    onFeeStepRetryable: () => setIsSubmitting(false)
  });

  const settlePublishToast = useCallback(() => {
    if (publishToastSettledRef.current) {
      return;
    }

    publishToastSettledRef.current = true;
    settlePublishInflight();
  }, []);

  const clearPublishDelayNoticeTimer = useCallback(() => {
    if (publishNoticeTimerRef.current !== null) {
      window.clearTimeout(publishNoticeTimerRef.current);
      publishNoticeTimerRef.current = null;
    }

    dismissPublishDelayNotice();
  }, []);

  const schedulePublishDelayNotice = useCallback(() => {
    if (publishNoticeTimerRef.current !== null) {
      window.clearTimeout(publishNoticeTimerRef.current);
    }

    publishNoticeTimerRef.current = window.setTimeout(() => {
      publishNoticeTimerRef.current = null;
      showPublishDelayNoticeForIndexer(t);
    }, PUBLISH_DELAY_NOTICE_MS);
  }, [t]);

  const queueRepostFeeBackup = useCallback(
    (postId: string, txHash: string) => {
      if (
        repostFeeQueuedRef.current ||
        repostFeeAttemptedRef.current ||
        !currentAccount?.address
      ) {
        return;
      }

      if (
        shouldSkipPublishActionHubFeeForTargetPost(post, {
          postRulePrepaid: usedPostRulePrepayRef.current
        })
      ) {
        return;
      }

      const feedRaw = post.feed?.address;
      const feedAddress =
        typeof feedRaw === "string" && isAddress(feedRaw) ? feedRaw : undefined;

      registerPublishFeePending({
        action: SocialPaymentActionType.REPOST,
        createPostTxHash: txHash,
        failureReason: "indexer_timeout",
        feedAddress,
        feeLabel: "REPOST",
        lensAccountAddress: currentAccount.address as Address,
        originalAuthor:
          resolveSocialPaymentPayoutAuthorForPayer(
            post,
            currentAccount.address
          ) ?? (post.author.address as Address),
        postId,
        publicationContext: "repost"
      });
      repostFeeQueuedRef.current = true;
    },
    [currentAccount?.address, post]
  );

  const handleIndexingFailed = useCallback(
    ({ receiptPostId }: { receiptPostId: string | null }) => {
      clearPublishDelayNoticeTimer();
      const toastId =
        repostProgressToastIdRef.current ??
        (receiptPostId
          ? getPublishToastId(receiptPostId)
          : PUBLISH_INFLIGHT_TOAST_ID);
      failPublishToast(toastId, "post.repost.indexingFailed", {
        settleInflight: !publishToastSettledRef.current
      });
      publishToastSettledRef.current = true;
      repostProgressToastIdRef.current = null;
      chainConfirmedRef.current = false;

      if (receiptPostId) {
        evictPublicationFromCache(cache, receiptPostId);
        clearPendingSocialPaymentFeeWithAlias(receiptPostId);
      }

      repostFeeQueuedRef.current = false;
      revertOptimisticRepostState();
    },
    [cache, clearPublishDelayNoticeTimer, revertOptimisticRepostState]
  );

  const handlePublishGiveUp = useCallback(
    ({
      feeWorkStarted,
      receiptPostId,
      txHash
    }: {
      feeWorkStarted: boolean;
      receiptPostId: string | null;
      txHash: string;
    }) => {
      if (!chainConfirmedRef.current) {
        settlePublishToast();
      }

      repostProgressToastIdRef.current = null;

      if (feeWorkStarted || !receiptPostId || !currentAccount?.address) {
        return;
      }

      queueRepostFeeBackup(receiptPostId, txHash);
    },
    [currentAccount?.address, queueRepostFeeBackup, settlePublishToast]
  );

  const {
    executeSeparatePostRulePrepay,
    hydrateAlreadyPrepaid,
    preparePostRulePlanBeforeMutation,
    resolvePostRulePrepayPlan
  } = useSocialPaymentPostRulePrepay({
    onError: (error) => onError(error as ApolloClientError)
  });

  const dismissRepostProgressToast = useCallback(() => {
    if (repostProgressToastIdRef.current == null) {
      return;
    }

    dismissPublishToast(repostProgressToastIdRef.current);
    repostProgressToastIdRef.current = null;
  }, []);

  const finalizeRepostAfterTxHash = useCallback(
    (hash: string) => {
      const consumePostRulePrepayFlag = () => {
        const prepaid = usedPostRulePrepayRef.current;
        usedPostRulePrepayRef.current = false;
        postRulePlanRef.current = null;
        return prepaid;
      };

      const runRepostSocialPaymentFee = async (
        indexedPost: IndexedPublicationForSocialPaymentFee,
        postRulePrepaid: boolean,
        markFeeWorkStarted: () => void
      ) => {
        if (
          shouldSkipPublishActionHubFeeForTargetPost(post, {
            postRulePrepaid
          })
        ) {
          repostProgressToastIdRef.current = null;
          return;
        }

        markFeeWorkStarted();

        const feeToastId =
          repostProgressToastIdRef.current ?? `hey-publish-${indexedPost.id}`;

        const outcome = await runConfigureExecuteFee({
          action: SocialPaymentActionType.REPOST,
          backgroundMode: true,
          createPostTxHash: hash,
          feeLabel: "REPOST",
          indexedPost,
          onFeeSuccess: async () => {
            refreshDailyHpClaim();
          },
          orchestratedFeeToasts: true,
          originalAuthor:
            resolveSocialPaymentPayoutAuthorForPayer(
              post,
              currentAccount?.address
            ) ?? (post.author.address as Address),
          publicationContext: "repost",
          toastId: feeToastId
        });

        if (outcome.outcome === "awaiting_user_retry") {
          return;
        }

        repostProgressToastIdRef.current = null;
      };

      const finalizeAfterIndexerReady = async (
        indexedPost: IndexedPublicationForSocialPaymentFee,
        markFeeWorkStarted: () => void
      ) => {
        updateCache();

        if (currentAccount?.address) {
          bumpAccountFeedSoftRefresh(
            currentAccount.address,
            AccountFeedType.Feed
          );
        }

        refreshDailyHpClaim();
        clearPublishDelayNoticeTimer();

        if (!chainConfirmedRef.current) {
          const successToastId =
            repostProgressToastIdRef.current ??
            getPublishToastId(String(indexedPost.id));

          publishToastSettledRef.current = true;
          completePublishToast(successToastId, "success", {
            kind: "repost",
            postSlug: resolveIndexedPublicationSlug(indexedPost)
          });
        }

        repostProgressToastIdRef.current = null;

        if (repostFeeAttemptedRef.current) {
          return;
        }

        repostFeeAttemptedRef.current = true;
        await runRepostSocialPaymentFee(
          indexedPost,
          consumePostRulePrepayFlag(),
          markFeeWorkStarted
        );
      };

      runPublishAfterBroadcast({
        buildStubFromReceiptPostId: buildRepostStubFromReceiptPostId,
        fetchers: publishIndexedPostFetchers,
        logContext: REPOST_LOG,
        onBroadcast: () => {
          repostProgressToastIdRef.current =
            repostProgressToastIdRef.current ?? PUBLISH_INFLIGHT_TOAST_ID;
        },
        onGiveUp: handlePublishGiveUp,
        onIndexed: async (indexedPost, { markFeeWorkStarted, source }) => {
          if (source === "receipt") {
            updateCache();
            return;
          }

          await finalizeAfterIndexerReady(indexedPost, markFeeWorkStarted);
        },
        onIndexerCatchUp: async (indexedPost, { markFeeWorkStarted }) => {
          await finalizeAfterIndexerReady(indexedPost, markFeeWorkStarted);
        },
        onIndexingFailed: handleIndexingFailed,
        onReceipt: (metadata) => {
          schedulePublishDelayNotice();

          if (metadata.postId) {
            setPendingPublicationPostId(
              pendingPublicationIdRef.current,
              metadata.postId
            );
            const toastId = attachPublishPostId(metadata.postId);
            repostProgressToastIdRef.current = toastId;
            settlePublishToast();
            showPublishConfirmedToast(toastId, t("post.repost.success"));
            chainConfirmedRef.current = true;
            queueRepostFeeBackup(metadata.postId, hash);
          } else {
            repostProgressToastIdRef.current =
              repostProgressToastIdRef.current ?? PUBLISH_INFLIGHT_TOAST_ID;
          }
          setIsSubmitting(false);
        },
        onReceiptFailed: (waitError) => {
          clearPublishDelayNoticeTimer();
          dismissRepostProgressToast();
          usedPostRulePrepayRef.current = false;
          postRulePlanRef.current = null;
          revertOptimisticRepostState();
          console.error(
            `${REPOST_LOG} repost tx wait failed after broadcast success`,
            {
              repostTxHash: hash,
              ...formatUnknownErrorForLog(waitError)
            }
          );
          setIsSubmitting(false);
          // One toast: onError shows it.
          onError({
            message: t("post.repost.processingFailed"),
            name: "Repost"
          } as ApolloClientError);
        },
        onReceiptSlow: schedulePublishDelayNotice,
        txHash: hash
      });
    },
    [
      buildRepostStubFromReceiptPostId,
      clearPublishDelayNoticeTimer,
      currentAccount?.address,
      dismissRepostProgressToast,
      handleIndexingFailed,
      handlePublishGiveUp,
      onError,
      post,
      publishIndexedPostFetchers,
      queueRepostFeeBackup,
      refreshDailyHpClaim,
      revertOptimisticRepostState,
      runConfigureExecuteFee,
      schedulePublishDelayNotice,
      setIsSubmitting,
      settlePublishToast,
      t,
      updateCache
    ]
  );

  const [repostMutation] = useRepostMutation({
    onCompleted: async ({ repost: repostResult }) => {
      if (suppressPostRuleOnCompletedRef.current) {
        suppressPostRuleOnCompletedRef.current = false;
        return;
      }

      await onRepostMutationCompletedRef.current(repostResult);
    },
    onError: (error) => {
      if (repostProgressToastIdRef.current) {
        dismissPublishToast(repostProgressToastIdRef.current);
        repostProgressToastIdRef.current = null;
      }
      onError(error as ApolloClientError);
    }
  });

  const handlePostRuleTransactionLifecycle = useCallback(
    async (
      transactionData: Parameters<
        typeof handleTransactionLifecycle
      >[0]["transactionData"]
    ) => {
      const basePlan = postRulePlanRef.current;

      if (!basePlan) {
        return handleTransactionLifecycle({
          onCompleted: finalizeRepostAfterTxHash,
          onError,
          transactionData
        });
      }

      const transactionRaw =
        typeof transactionData === "object" &&
        transactionData &&
        "raw" in transactionData &&
        transactionData.raw
          ? transactionData.raw
          : null;
      const lensAccountAddress = currentAccount?.address as Address | undefined;
      const authorResolution = resolveCreatePostAuthorFromLensTransactionDetail(
        transactionRaw,
        lensAccountAddress
      );
      const prepayPayer = authorResolution.author;
      const verified = await resolveVerifiedPostRulePlan(
        basePlan,
        prepayPayer,
        lensAccountAddress,
        hydrateAlreadyPrepaid
      );

      if (verified.kind !== "postRule") {
        usedPostRulePrepayRef.current = false;
        postRulePlanRef.current = null;
        setIsSubmitting(false);
        return;
      }

      const plan = verified;
      postRulePlanRef.current = plan;

      if (plan.alreadyPrepaid) {
        return handleTransactionLifecycle({
          onCompleted: finalizeRepostAfterTxHash,
          onError,
          transactionData
        });
      }

      if (canMergePostRulePrepayIntoLensTransaction(transactionData)) {
        usedPostRulePrepayRef.current = true;
        return handleTransactionLifecycle({
          onCompleted: finalizeRepostAfterTxHash,
          onError,
          transactionData: mergePostRulePaymentIntoLensTransactionRequest(
            transactionData,
            plan.context
          )
        });
      }

      try {
        await executeSeparatePostRulePrepay(plan.context, {
          prepayPayer,
          silent: true,
          transactionRaw
        });
        postRulePlanRef.current = { ...plan, alreadyPrepaid: true };
        usedPostRulePrepayRef.current = true;
      } catch {
        if (repostProgressToastIdRef.current) {
          dismissPublishToast(repostProgressToastIdRef.current);
          repostProgressToastIdRef.current = null;
        }
        revertOptimisticRepostState();
        usedPostRulePrepayRef.current = false;
        postRulePlanRef.current = null;
        setIsSubmitting(false);
        return;
      }

      const retryVariables = postRuleMutationVariablesRef.current;
      if (!retryVariables) {
        usedPostRulePrepayRef.current = false;
        postRulePlanRef.current = null;
        setIsSubmitting(false);
        onError({
          message: ERRORS.SomethingWentWrong,
          name: "Repost"
        } as ApolloClientError);
        return;
      }

      suppressPostRuleOnCompletedRef.current = true;

      try {
        const { data } = await repostMutation({ variables: retryVariables });

        if (!data?.repost) {
          usedPostRulePrepayRef.current = false;
          postRulePlanRef.current = null;
          setIsSubmitting(false);
          onError({
            message: ERRORS.SomethingWentWrong,
            name: "Repost"
          } as ApolloClientError);
          return;
        }

        if (data.repost.__typename === "PostResponse") {
          await finalizeRepostAfterTxHash(data.repost.hash);
          return;
        }

        return handlePostRuleTransactionLifecycle(data.repost);
      } catch (error) {
        usedPostRulePrepayRef.current = false;
        postRulePlanRef.current = null;
        setIsSubmitting(false);
        onError(error as ApolloClientError);
      }
    },
    [
      currentAccount?.address,
      executeSeparatePostRulePrepay,
      finalizeRepostAfterTxHash,
      handleTransactionLifecycle,
      hydrateAlreadyPrepaid,
      onError,
      repostMutation,
      setIsSubmitting
    ]
  );

  const handleRepostMutationCompleted = useCallback(
    async (repostResult: RepostMutation["repost"]) => {
      const pendingHydration = postRulePlanHydrationRef.current;

      if (pendingHydration) {
        postRulePlanHydrationRef.current = null;
        const hydrated = await pendingHydration;

        if (hydrated.kind === "postRule" && postRulePlanRef.current) {
          postRulePlanRef.current = hydrated;
          usedPostRulePrepayRef.current = hydrated.alreadyPrepaid;
        }
      }

      if (repostResult.__typename === "PostResponse") {
        await finalizeRepostAfterTxHash(repostResult.hash);
        return;
      }

      if (postRulePlanRef.current) {
        await handlePostRuleTransactionLifecycle(repostResult);
        return;
      }

      await handleTransactionLifecycle({
        onCompleted: finalizeRepostAfterTxHash,
        onError,
        transactionData: repostResult
      });
    },
    [
      finalizeRepostAfterTxHash,
      handlePostRuleTransactionLifecycle,
      handleTransactionLifecycle,
      onError
    ]
  );

  onRepostMutationCompletedRef.current = handleRepostMutationCompleted;

  const handleCreateRepost = async () => {
    if (!currentAccount) {
      openLoginModal(buildPostAuthIntent(post, "repost"));
      return;
    }

    setIsSubmitting(true);
    umami.track("repost");
    hapticSuccess();
    applyOptimisticRepost();
    pendingPublicationIdRef.current = addPendingPublication({
      attachments: [],
      author: currentAccount,
      content: "",
      // Shown wherever the viewer's own activity appears (home, profile).
      feedAddress: null,
      kind: "repost",
      parentPostId: null,
      quotedPost: null,
      repostOf: post
    });
    usedPostRulePrepayRef.current = false;
    postRulePlanRef.current = null;
    postRulePlanHydrationRef.current = null;
    postRuleMutationVariablesRef.current = null;
    repostFeeAttemptedRef.current = false;
    repostFeeQueuedRef.current = false;
    chainConfirmedRef.current = false;
    publishToastSettledRef.current = false;
    clearPublishDelayNoticeTimer();
    repostProgressToastIdRef.current = beginPublishSubmitting();

    const basePlan = resolvePostRulePrepayPlan(
      post,
      SocialPaymentActionType.REPOST,
      currentAccount?.address
    );

    if (basePlan.kind === "postRule") {
      // The mutation only needs `processingParams`, which do not depend on the
      // prepaid flag, so the `hasPrepaid` read runs in parallel with the Lens
      // API call instead of in front of it. The completion handler awaits it.
      postRulePlanRef.current = basePlan;
      usedPostRulePrepayRef.current = false;
      postRulePlanHydrationRef.current =
        preparePostRulePlanBeforeMutation(basePlan);

      const variables: RepostMutationVariables = {
        request: {
          post: post.id,
          postRulesProcessingParams: basePlan.processingParams
        }
      };
      postRuleMutationVariablesRef.current = variables;

      await repostMutation({ variables });
      return;
    }

    await repostMutation({
      variables: {
        request: {
          post: post.id
        }
      }
    });
  };

  return (
    <MenuItem
      aria-busy={isSubmitting || undefined}
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      disabled={isSubmitting}
      onClick={handleCreateRepost}
    >
      <RepostIcon className="size-icon-sm shrink-0" />
      <div>{hasReposted ? t("post.repost.again") : t("post.repost.label")}</div>
    </MenuItem>
  );
};

export default Repost;
