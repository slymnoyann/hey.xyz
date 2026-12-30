import { useApolloClient } from "@apollo/client";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef } from "react";
import { toast } from "sonner";
import { type Address, isAddress } from "viem";
import { AccountFeedType, HomeFeedType } from "@/data/enums";
import { ERRORS, WALLET_ERRORS } from "@/data/errors";
import {
  resolveCreatePostAuthorFromLensTransactionDetail,
  withResolvedCreatePostFeed
} from "@/helpers/decodeCreatePostAuthorFromLensTx";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import { PUBLISH_DELAY_NOTICE_MS } from "@/helpers/indexerPollBackoff";
import {
  isAwaitingFirstPost,
  markCurrentAccountFirstStep
} from "@/helpers/markCurrentAccountFirstStep";
import {
  revertPostOperationOptimisticFlag,
  setPostOperationOptimisticFlag
} from "@/helpers/optimisticPostOperationsInCache";
import { finalizeOptimisticQuotePublish } from "@/helpers/optimisticShareStatActions";
import { migratePendingFeeForIndexedPublication } from "@/helpers/pendingSocialPaymentFee/fetchIndexedPostForFeeResume";
import type { PollCreateParams } from "@/helpers/pollAction";
import { buildIndexedPostStubForSocialPaymentFee } from "@/helpers/publish/buildIndexedPostStubForSocialPaymentFee";
import { evictPublicationFromCache } from "@/helpers/publish/evictPublicationFromCache";
import type { PublishReceiptMetadata } from "@/helpers/publish/extractPostIdFromPublishReceipt";
import {
  createPublishIndexedPostFetchers,
  runPublishAfterBroadcast
} from "@/helpers/publish/finalizePublishAfterReceipt";
import {
  bindPublishRecovery,
  dropPublishRecoveryByTx,
  getPublishRecoveryByTx,
  markPublishRecoveryNotified,
  openPublishRecovery,
  recoveryIdForVariables,
  rememberRecoveryForVariables
} from "@/helpers/publish/publishRecovery";
import { registerPublishFeePending } from "@/helpers/publish/registerPublishFeePending";
import { resolveIndexedPublicationSlug } from "@/helpers/publish/resolveIndexedPublicationSlug";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { seedPostInApolloCache } from "@/helpers/seedApolloNavigationCache";
import { settleCommentPublishInUi } from "@/helpers/settleCommentPublishInUi";
import { SocialPaymentActionType } from "@/helpers/socialPaymentAction";
import { getSocialPaymentPostRuleV2FeeWei } from "@/helpers/socialPaymentActionTypes";
import {
  canPrepaidOriginalPostOnFeed,
  getOriginalPostSocialPaymentRuleContext,
  getSocialPaymentPostRuleFeeWei,
  getSocialPaymentRuleContext,
  isV2OriginalPostRuleContext,
  readSocialPaymentGroupAddressFromCreatePostRequest,
  resolveSocialPaymentPayoutAuthorForPayer
} from "@/helpers/socialPaymentPostRule";
import {
  canDecodeLensAccountTransactionForPostRuleMerge,
  canMergePostRulePaymentIntoDirectFeedTransaction,
  canMergePostRulePrepayIntoLensTransaction,
  mergePostRuleHelperValueIntoDirectFeedTransactionRequest,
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
import {
  failureReason,
  type PublishKind,
  trackFunnel
} from "@/helpers/trackFunnel";
import useConfigurePollPostAction from "@/hooks/useConfigurePollPostAction";
import useEnsureLensAccountCanPaySocialPaymentFee from "@/hooks/useEnsureLensAccountCanPaySocialPaymentFee";
import { useLocale } from "@/hooks/useLocale";
import useSocialPaymentFeeAfterIndexedPost, {
  type IndexedPublicationForSocialPaymentFee,
  type SocialPaymentFeePipelineOutcome
} from "@/hooks/useSocialPaymentFeeAfterIndexedPost";
import useSocialPaymentPostRulePrepay, {
  resolveVerifiedPostRulePlan,
  type SocialPaymentPostRulePrepayOutcome
} from "@/hooks/useSocialPaymentPostRulePrepay";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import {
  type AnyPostFragment,
  type CreatePostMutation,
  type CreatePostMutationVariables,
  type PostFragment,
  useCreatePostMutation,
  usePostLazyQuery
} from "@/indexer/generated";
import { bumpAccountFeedSoftRefresh } from "@/store/non-persisted/account/useAccountFeedManualRefreshStore";
import { bumpHomeFeedSoftRefresh } from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import { useOptimisticShareStatStore } from "@/store/non-persisted/post/useOptimisticShareStatStore";
import {
  addPendingPublication,
  attachIndexedPendingPublication,
  type PendingPublicationAttachment,
  removePendingPublication,
  setPendingPublicationPostId
} from "@/store/non-persisted/post/usePendingPublicationsStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { clearPendingSocialPaymentFeeWithAlias } from "@/store/persisted/usePendingSocialPaymentFeeStore";
import type { ApolloClientError } from "@/types/errors";

const PROFILE_MEDIA_METADATA_TYPENAMES = new Set([
  "AudioMetadata",
  "ImageMetadata",
  "VideoMetadata"
]);

const bumpOwnAccountFeedAfterPublish = (
  address: string | undefined,
  kind: "comment" | "post" | "quote",
  metadataTypename?: string | null
): void => {
  if (!address) {
    return;
  }

  if (kind === "comment") {
    bumpAccountFeedSoftRefresh(address, AccountFeedType.Replies);
    return;
  }

  bumpAccountFeedSoftRefresh(address, AccountFeedType.Feed);
  bumpHomeFeedSoftRefresh(HomeFeedType.FOLLOWING, { preserveScroll: true });

  if (
    metadataTypename &&
    PROFILE_MEDIA_METADATA_TYPENAMES.has(metadataTypename)
  ) {
    bumpAccountFeedSoftRefresh(address, AccountFeedType.Media);
  }
};

const CREATE_POST_LOG = "[Hey CreatePost]";

type PostRulePlan = Extract<
  SocialPaymentPostRulePrepayOutcome,
  { kind: "postRule" }
>;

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

interface CreatePostProps {
  commentOn?: PostFragment;
  onFeeAbandoned?: () => void;
  onFeeStepRetryable?: () => void;
  quoteOf?: PostFragment;
  onCompleted: () => string | null;
  onError: (error: ApolloClientError, recoveryId?: string | null) => void;
}

/** What the composer had on screen, shown in the feed before indexing. */
export interface CreatePostPendingPreview {
  attachments: PendingPublicationAttachment[];
  content: string;
}

const useCreatePost = ({
  commentOn,
  onFeeAbandoned,
  onFeeStepRetryable,
  quoteOf,
  onCompleted,
  onError: onErrorProp
}: CreatePostProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const isComment = Boolean(commentOn);
  const isQuote = Boolean(quoteOf);
  const publishKind: PublishKind = isComment
    ? "comment"
    : isQuote
      ? "quote"
      : "post";
  /** Broadcasts already counted: the indexer can report one post twice. */
  const countedTxRef = useRef(new Set<string>());
  /** Feed card shown for this attempt until the indexed post replaces it. */
  const pendingPublicationIdRef = useRef<string | null>(null);
  /**
   * The composer is released as soon as a publish starts, so a second publish
   * can begin while the first is still confirming. Each broadcast keeps its
   * own card through this map; post-broadcast steps look the card up by tx.
   */
  const pendingIdByTxRef = useRef(new Map<string, string>());
  const pendingIdForTx = useCallback(
    (txHash?: string | null): string | null =>
      (txHash ? pendingIdByTxRef.current.get(txHash) : undefined) ??
      pendingPublicationIdRef.current,
    []
  );
  const dropPendingPublication = useCallback((localId?: string | null) => {
    const target = localId ?? pendingPublicationIdRef.current;
    removePendingPublication(target);

    if (pendingPublicationIdRef.current === target) {
      pendingPublicationIdRef.current = null;
    }
  }, []);
  // Every publish failure reports here, so the instant feed card goes with it.
  const onError = useCallback(
    (error: ApolloClientError, recoveryId?: string | null) => {
      dropPendingPublication();
      trackFunnel("publish_failed", {
        kind: publishKind,
        reason: failureReason(error)
      });
      onErrorProp(error, recoveryId);
    },
    [dropPendingPublication, onErrorProp, publishKind]
  );
  const handleTransactionLifecycle = useTransactionLifecycle();
  const [getPost] = usePostLazyQuery({
    fetchPolicy: "network-only"
  });
  const apolloClient = useApolloClient();
  const queryClient = useQueryClient();
  const { cache } = apolloClient;
  const refreshDailyHpClaim = useCallback(() => {
    requestDailyHpClaimRefresh();
    void queryClient.invalidateQueries({
      queryKey: [DAILY_HP_CLAIM_QUERY_KEY]
    });
  }, [queryClient]);
  const configurePollPostAction = useConfigurePollPostAction({
    // The post itself is out by now: not a failed publish.
    onError: (error) => {
      dropPendingPublication();
      onErrorProp(error as ApolloClientError);
    }
  });
  const {
    bumpOptimisticComment,
    bumpOptimisticQuote,
    revertOptimisticComment,
    revertOptimisticQuote
  } = useOptimisticShareStatStore();
  const { runConfigureExecuteFee } = useSocialPaymentFeeAfterIndexedPost({
    onError: onErrorProp,
    onFeeAbandoned,
    onFeeStepRetryable
  });
  const {
    executeSeparatePostRulePrepay,
    hydrateAlreadyPrepaid,
    preparePostRulePlanBeforeMutation,
    resolvePostRulePrepayPlan
  } = useSocialPaymentPostRulePrepay({
    onError: (error) => onError(error as ApolloClientError)
  });
  const ensureLensAccountCanPaySocialPaymentFee =
    useEnsureLensAccountCanPaySocialPaymentFee();
  const usedPostRulePrepayRef = useRef(false);
  const postRulePlanRef = useRef<PostRulePlan | null>(null);
  /** Comment/quote `hasPrepaid` read started alongside the Lens mutation. */
  const postRulePlanHydrationRef =
    useRef<Promise<SocialPaymentPostRulePrepayOutcome> | null>(null);
  const postRuleMutationVariablesRef =
    useRef<CreatePostMutationVariables | null>(null);
  const publishProgressToastIdRef = useRef<string | number | null>(null);
  const publishFeeAttemptedRef = useRef(false);
  const publishFeeQueuedRef = useRef(false);
  const chainConfirmedRef = useRef(false);
  const publishToastSettledRef = useRef(false);
  const publishNoticeTimerRef = useRef<number | null>(null);
  const publishReceiptPostIdRef = useRef<string | null>(null);
  const publishIndexedCommentPostIdRef = useRef<string | null>(null);
  const commentPublishFinalizedRef = useRef(false);
  const suppressPostRuleOnCompletedRef = useRef(false);
  const pendingPollRef = useRef<PollCreateParams | null>(null);
  const pollAttachAttemptedRef = useRef(false);
  const onCreatePostMutationCompletedRef = useRef<
    (post: CreatePostMutation["post"]) => Promise<void>
  >(async () => undefined);

  const applyPublishOptimismIfNeeded = useCallback(() => {
    if (isQuote && quoteOf) {
      bumpOptimisticQuote(
        quoteOf.id,
        sanitizePostStatCount(quoteOf.stats?.quotes ?? 0)
      );
      setPostOperationOptimisticFlag(
        cache,
        quoteOf.operations,
        "hasQuoted",
        true
      );
    }

    if (isComment && commentOn) {
      bumpOptimisticComment(
        commentOn.id,
        sanitizePostStatCount(commentOn.stats?.comments ?? 0)
      );
      setPostOperationOptimisticFlag(
        cache,
        commentOn.operations,
        "hasCommented",
        true
      );
    }
  }, [
    bumpOptimisticComment,
    bumpOptimisticQuote,
    cache,
    commentOn,
    isComment,
    isQuote,
    quoteOf
  ]);

  const revertPublishOptimismIfNeeded = useCallback(
    (pendingLocalId?: string | null) => {
      dropPendingPublication(pendingLocalId);

      if (isQuote && quoteOf) {
        revertOptimisticQuote(quoteOf.id);
        revertPostOperationOptimisticFlag(
          cache,
          quoteOf.operations,
          "hasQuoted"
        );
      }

      if (isComment && commentOn) {
        revertOptimisticComment(commentOn.id);
        revertPostOperationOptimisticFlag(
          cache,
          commentOn.operations,
          "hasCommented"
        );
      }
    },
    [
      cache,
      commentOn,
      dropPendingPublication,
      isComment,
      isQuote,
      quoteOf,
      revertOptimisticComment,
      revertOptimisticQuote
    ]
  );

  const dismissPublishProgressToast = useCallback(() => {
    if (publishProgressToastIdRef.current == null) {
      return;
    }

    dismissPublishToast(publishProgressToastIdRef.current);
    publishProgressToastIdRef.current = null;
  }, []);

  const showPublishProgressToast = useCallback(() => {
    dismissPublishProgressToast();
    publishProgressToastIdRef.current = beginPublishSubmitting();
  }, [dismissPublishProgressToast]);

  const publishIndexedPostFetchers = useMemo(
    () =>
      createPublishIndexedPostFetchers(getPost, CREATE_POST_LOG, apolloClient),
    [apolloClient, getPost]
  );

  const buildCreatePostStubFromReceiptPostId = useCallback(
    (postId: string, receiptMetadata: PublishReceiptMetadata) => {
      const targetPost = commentOn ?? quoteOf;

      if (targetPost && currentAccount?.address) {
        return buildIndexedPostStubForSocialPaymentFee({
          context: "createPost",
          postId,
          reference: isComment ? "comment" : isQuote ? "quote" : undefined,
          referencedPost: {
            author: targetPost.author,
            feed: targetPost.feed,
            id: String(targetPost.id)
          },
          targetPost: {
            author: { address: currentAccount.address },
            feed: targetPost.feed
          } as Pick<PostFragment, "author" | "feed">
        }) as PostFragment;
      }

      if (!currentAccount?.address || !receiptMetadata.feedAddress) {
        return null;
      }

      return buildIndexedPostStubForSocialPaymentFee({
        authorAddress: currentAccount.address as Address,
        context: "createPost",
        feedAddress: receiptMetadata.feedAddress,
        postId
      }) as PostFragment;
    },
    [commentOn, currentAccount?.address, isComment, isQuote, quoteOf]
  );

  const consumePostRulePrepayFlag = useCallback(() => {
    const prepaid =
      usedPostRulePrepayRef.current ||
      isV2OriginalPostRuleContext(postRulePlanRef.current?.context);
    usedPostRulePrepayRef.current = false;
    postRulePlanRef.current = null;
    return prepaid;
  }, []);

  const finalizePublishForIndexedPost = useCallback(
    (
      indexedPost: IndexedPublicationForSocialPaymentFee,
      pendingLocalId?: string | null
    ) => {
      if (indexedPost.__typename !== "Post") {
        return;
      }

      seedPostInApolloCache(apolloClient, indexedPost);
      attachIndexedPendingPublication(
        pendingLocalId ?? pendingPublicationIdRef.current,
        indexedPost as AnyPostFragment
      );

      bumpOwnAccountFeedAfterPublish(
        currentAccount?.address,
        publishKind,
        indexedPost.metadata?.__typename
      );

      if (isQuote && quoteOf) {
        finalizeOptimisticQuotePublish(cache, quoteOf);
      }

      if (isComment && commentOn) {
        if (commentPublishFinalizedRef.current) {
          return;
        }

        commentPublishFinalizedRef.current = true;
        publishIndexedCommentPostIdRef.current = String(indexedPost.id);
        settleCommentPublishInUi({
          apolloClient,
          commentPost: indexedPost,
          logContext: "[createPost]",
          parentPost: commentOn
        });
      }

      refreshDailyHpClaim();
    },
    [
      apolloClient,
      cache,
      commentOn,
      currentAccount?.address,
      isComment,
      isQuote,
      quoteOf,
      refreshDailyHpClaim
    ]
  );

  const attachPendingPollToIndexedPost = useCallback(
    async (
      indexedPost: IndexedPublicationForSocialPaymentFee
    ): Promise<IndexedPublicationForSocialPaymentFee> => {
      const poll = pendingPollRef.current;

      if (
        !poll ||
        pollAttachAttemptedRef.current ||
        indexedPost.__typename !== "Post"
      ) {
        return indexedPost;
      }

      pollAttachAttemptedRef.current = true;

      try {
        await configurePollPostAction({
          poll,
          post: indexedPost,
          postId: String(indexedPost.id)
        });
        pendingPollRef.current = null;

        const { data } = await getPost({
          fetchPolicy: "network-only",
          variables: { request: { post: String(indexedPost.id) } }
        });

        if (
          data?.post?.__typename === "Post" ||
          data?.post?.__typename === "Repost"
        ) {
          return data.post;
        }
      } catch (error) {
        console.error(`${CREATE_POST_LOG} poll action attach failed`, {
          postId: indexedPost.id,
          ...formatErrorForLog(error)
        });
      }

      return indexedPost;
    },
    [configurePollPostAction, getPost]
  );

  const runPublishBackgroundWork = useCallback(
    async (
      txHash: string,
      indexedPost: IndexedPublicationForSocialPaymentFee,
      action: SocialPaymentActionType,
      feeLabel: string,
      originalAuthor: Address | undefined,
      skipHubFee: boolean
    ): Promise<SocialPaymentFeePipelineOutcome | undefined> => {
      if (skipHubFee) {
        return { outcome: "completed" };
      }

      const toastId =
        publishProgressToastIdRef.current ??
        getPublishToastId(String(indexedPost.id));

      return runConfigureExecuteFee({
        action,
        backgroundMode: true,
        createPostTxHash: txHash,
        feeLabel,
        indexedPost,
        onFeeSuccess: async () => {
          refreshDailyHpClaim();
        },
        orchestratedFeeToasts: true,
        originalAuthor,
        publicationContext: "createPost",
        toastId
      });
    },
    [refreshDailyHpClaim, runConfigureExecuteFee]
  );

  const publishConfirmedMessage = useCallback(() => {
    if (isComment) {
      return t("post.publish.publishedSuccessComment");
    }

    if (isQuote) {
      return t("post.publish.publishedSuccessQuote");
    }

    return t("post.publish.publishedSuccess");
  }, [isComment, isQuote, t]);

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

  const settlePublishToast = useCallback(() => {
    if (publishToastSettledRef.current) {
      return;
    }

    publishToastSettledRef.current = true;
    settlePublishInflight();
  }, []);

  const showPublishDelayToast = useCallback(
    (toastId: string | number) => {
      settlePublishToast();
      showPublishConfirmedToast(toastId, publishConfirmedMessage());
    },
    [publishConfirmedMessage, settlePublishToast]
  );

  const queuePublishFeeBackup = useCallback(
    (
      postId: string,
      txHash: string,
      feedRaw: PublishReceiptMetadata["feedAddress"]
    ) => {
      if (
        publishFeeQueuedRef.current ||
        publishFeeAttemptedRef.current ||
        !currentAccount?.address
      ) {
        return;
      }

      const targetPost = commentOn ?? quoteOf;
      const skipHubFee = shouldSkipPublishActionHubFeeForTargetPost(
        targetPost,
        {
          postRulePrepaid:
            usedPostRulePrepayRef.current ||
            isV2OriginalPostRuleContext(postRulePlanRef.current?.context)
        }
      );

      if (skipHubFee) {
        return;
      }

      const isPlainPost = !isComment && !isQuote;
      const resolvedFeed = targetPost?.feed?.address ?? feedRaw;
      const feedAddress =
        typeof resolvedFeed === "string" && isAddress(resolvedFeed)
          ? resolvedFeed
          : undefined;

      registerPublishFeePending({
        action: isPlainPost
          ? SocialPaymentActionType.POST
          : isComment
            ? SocialPaymentActionType.COMMENT
            : SocialPaymentActionType.QT,
        createPostTxHash: txHash,
        failureReason: "indexer_timeout",
        feedAddress,
        feeLabel: isPlainPost ? "POST" : isComment ? "COMMENT" : "QT",
        lensAccountAddress: currentAccount.address as Address,
        originalAuthor:
          resolveSocialPaymentPayoutAuthorForPayer(
            targetPost,
            currentAccount.address
          ) ?? undefined,
        postId,
        publicationContext: "createPost"
      });
      publishFeeQueuedRef.current = true;
    },
    [commentOn, currentAccount?.address, isComment, isQuote, quoteOf]
  );

  const handleIndexingFailed = useCallback(
    ({
      receiptPostId,
      txHash
    }: {
      receiptPostId: string | null;
      txHash: string;
    }) => {
      trackFunnel("publish_failed", { kind: publishKind, reason: "other" });
      clearPublishDelayNoticeTimer();
      const toastId =
        publishProgressToastIdRef.current ??
        (receiptPostId
          ? getPublishToastId(receiptPostId)
          : PUBLISH_INFLIGHT_TOAST_ID);
      const recovery = getPublishRecoveryByTx(txHash);
      failPublishToast(toastId, "post.publish.indexingFailed", {
        actionLabel: recovery ? t("post.publish.openDraft") : undefined,
        description: recovery?.needsReplacementMedia
          ? t("post.publish.mediaMissing")
          : undefined,
        onAction: recovery
          ? () => {
              if (openPublishRecovery(recovery.id) === "busy") {
                toast(t("post.publish.draftBusy"));
              }
            }
          : undefined,
        settleInflight: !publishToastSettledRef.current
      });
      if (recovery) {
        markPublishRecoveryNotified(recovery.id);
      }
      publishToastSettledRef.current = true;
      publishProgressToastIdRef.current = null;
      chainConfirmedRef.current = false;

      const postId = receiptPostId ?? publishReceiptPostIdRef.current;

      if (postId) {
        evictPublicationFromCache(cache, postId);
        clearPendingSocialPaymentFeeWithAlias(postId);
      }

      publishFeeQueuedRef.current = false;
      revertPublishOptimismIfNeeded(pendingIdForTx(txHash));
    },
    [
      cache,
      clearPublishDelayNoticeTimer,
      publishKind,
      revertPublishOptimismIfNeeded,
      t
    ]
  );

  const handlePublishGiveUp = useCallback(
    ({
      feeWorkStarted,
      receiptFeedAddress,
      receiptPostId,
      txHash
    }: {
      feeWorkStarted: boolean;
      receiptFeedAddress: PublishReceiptMetadata["feedAddress"];
      receiptPostId: string | null;
      txHash: string;
    }) => {
      if (!chainConfirmedRef.current) {
        settlePublishToast();
      }

      publishProgressToastIdRef.current = null;

      void (async () => {
        if (receiptPostId && currentAccount?.address) {
          const stub = buildCreatePostStubFromReceiptPostId(receiptPostId, {
            feedAddress: receiptFeedAddress,
            postId: receiptPostId
          });

          if (stub) {
            await attachPendingPollToIndexedPost(
              stub as IndexedPublicationForSocialPaymentFee
            );
          }
        }

        if (feeWorkStarted || !receiptPostId || !currentAccount?.address) {
          return;
        }

        queuePublishFeeBackup(receiptPostId, txHash, receiptFeedAddress);
      })();
    },
    [
      attachPendingPollToIndexedPost,
      buildCreatePostStubFromReceiptPostId,
      currentAccount?.address,
      queuePublishFeeBackup,
      settlePublishToast
    ]
  );

  const finalizeAfterIndexerReady = useCallback(
    async (
      txHash: string,
      indexedPost: IndexedPublicationForSocialPaymentFee,
      markFeeWorkStarted: () => void
    ) => {
      const isPlainPost = !isComment && !isQuote;

      if (!isPlainPost && !isComment && !isQuote) {
        return;
      }

      const postToFinalize = await attachPendingPollToIndexedPost(indexedPost);

      finalizePublishForIndexedPost(postToFinalize, pendingIdForTx(txHash));
      migratePendingFeeForIndexedPublication(txHash, String(postToFinalize.id));
      clearPublishDelayNoticeTimer();
      dropPublishRecoveryByTx(txHash);

      if (!countedTxRef.current.has(txHash)) {
        countedTxRef.current.add(txHash);
        trackFunnel("publish_success", {
          first_post: isPlainPost && isAwaitingFirstPost() ? "1" : "0",
          kind: publishKind
        });
      }

      if (isPlainPost) {
        markCurrentAccountFirstStep("firstPost");
      }

      if (
        postToFinalize.__typename === "Post" &&
        (!chainConfirmedRef.current || postToFinalize.slug)
      ) {
        const successToastId =
          publishProgressToastIdRef.current ??
          getPublishToastId(String(postToFinalize.id));

        publishToastSettledRef.current = true;
        completePublishToast(successToastId, "success", {
          kind: isComment ? "comment" : isQuote ? "quote" : "post",
          postSlug: resolveIndexedPublicationSlug(postToFinalize)
        });
      }

      publishProgressToastIdRef.current = null;

      if (publishFeeAttemptedRef.current) {
        return;
      }

      publishFeeAttemptedRef.current = true;

      const action = isPlainPost
        ? SocialPaymentActionType.POST
        : isComment
          ? SocialPaymentActionType.COMMENT
          : SocialPaymentActionType.QT;
      const feeLabel = isPlainPost ? "POST" : isComment ? "COMMENT" : "QT";
      const originalAuthor =
        isComment || isQuote
          ? (resolveSocialPaymentPayoutAuthorForPayer(
              commentOn ?? quoteOf,
              currentAccount?.address
            ) ?? undefined)
          : undefined;

      const targetPost = commentOn ?? quoteOf;
      const postRulePrepaid = consumePostRulePrepayFlag();
      const skipHubFee = shouldSkipPublishActionHubFeeForTargetPost(
        targetPost,
        {
          postRulePrepaid
        }
      );

      if (!skipHubFee) {
        markFeeWorkStarted();
      }

      await runPublishBackgroundWork(
        txHash,
        postToFinalize,
        action,
        feeLabel,
        originalAuthor,
        skipHubFee
      );

      publishProgressToastIdRef.current = null;
    },
    [
      apolloClient,
      attachPendingPollToIndexedPost,
      clearPublishDelayNoticeTimer,
      commentOn,
      consumePostRulePrepayFlag,
      currentAccount?.address,
      finalizePublishForIndexedPost,
      isComment,
      isQuote,
      quoteOf,
      runPublishBackgroundWork
    ]
  );

  const finalizeAfterBroadcast = useCallback(
    (txHash: string) => {
      if (pendingPublicationIdRef.current) {
        pendingIdByTxRef.current.set(txHash, pendingPublicationIdRef.current);
      }

      const typeLabel = isComment
        ? t("home.composer.comment")
        : isQuote
          ? t("home.composer.quote")
          : t("home.composer.post");

      runPublishAfterBroadcast({
        buildStubFromReceiptPostId: buildCreatePostStubFromReceiptPostId,
        fetchers: publishIndexedPostFetchers,
        logContext: CREATE_POST_LOG,
        onBroadcast: () => {
          publishProgressToastIdRef.current =
            publishProgressToastIdRef.current ?? PUBLISH_INFLIGHT_TOAST_ID;
        },
        onGiveUp: handlePublishGiveUp,
        onIndexed: async (indexedPost, { markFeeWorkStarted, source }) => {
          if (source === "receipt") {
            return;
          }

          await finalizeAfterIndexerReady(
            txHash,
            indexedPost,
            markFeeWorkStarted
          );
        },
        onIndexerCatchUp: async (indexedPost, { markFeeWorkStarted }) => {
          await finalizeAfterIndexerReady(
            txHash,
            indexedPost,
            markFeeWorkStarted
          );
        },
        onIndexingFailed: handleIndexingFailed,
        onReceipt: (metadata) => {
          schedulePublishDelayNotice();

          if (metadata.postId) {
            publishReceiptPostIdRef.current = metadata.postId;
            setPendingPublicationPostId(
              pendingIdForTx(txHash),
              metadata.postId
            );
            const toastId = attachPublishPostId(metadata.postId);
            publishProgressToastIdRef.current = toastId;
            showPublishDelayToast(toastId);
            chainConfirmedRef.current = true;
            queuePublishFeeBackup(
              metadata.postId,
              txHash,
              metadata.feedAddress
            );
            return;
          }

          publishProgressToastIdRef.current =
            publishProgressToastIdRef.current ?? PUBLISH_INFLIGHT_TOAST_ID;
        },
        onReceiptFailed: (waitError) => {
          clearPublishDelayNoticeTimer();
          const toastId = publishProgressToastIdRef.current;

          if (toastId != null) {
            dismissPublishToast(toastId);
            publishToastSettledRef.current = true;
          }

          publishProgressToastIdRef.current = null;
          usedPostRulePrepayRef.current = false;
          postRulePlanRef.current = null;
          revertPublishOptimismIfNeeded(pendingIdForTx(txHash));
          console.error(
            `${CREATE_POST_LOG} createPost tx wait failed after broadcast success`,
            {
              createPostTxHash: txHash,
              ...formatErrorForLog(waitError)
            }
          );
          // One toast: onError shows it (and offers the draft back).
          onError(
            {
              message: t("post.publish.processingFailed").replace(
                "{type}",
                typeLabel
              ),
              name: "CreatePost"
            } as ApolloClientError,
            getPublishRecoveryByTx(txHash)?.id
          );
        },
        onReceiptSlow: schedulePublishDelayNotice,
        txHash
      });
    },
    [
      buildCreatePostStubFromReceiptPostId,
      clearPublishDelayNoticeTimer,
      finalizeAfterIndexerReady,
      handleIndexingFailed,
      handlePublishGiveUp,
      isComment,
      isQuote,
      onError,
      publishIndexedPostFetchers,
      queuePublishFeeBackup,
      revertPublishOptimismIfNeeded,
      schedulePublishDelayNotice,
      showPublishDelayToast,
      t
    ]
  );

  const onCompletedWithTransaction = useCallback(
    (hash: string) => {
      if (publishProgressToastIdRef.current == null) {
        showPublishProgressToast();
      }

      finalizeAfterBroadcast(hash);
    },
    [finalizeAfterBroadcast, showPublishProgressToast]
  );

  const [createPostMutation] = useCreatePostMutation({
    onCompleted: async ({ post }, clientOptions) => {
      const recoveryId = clientOptions?.context?.publishRecoveryId;

      if (
        typeof recoveryId === "string" &&
        post.__typename === "PostResponse"
      ) {
        bindPublishRecovery(recoveryId, post.hash);
      }

      if (suppressPostRuleOnCompletedRef.current) {
        suppressPostRuleOnCompletedRef.current = false;
        return;
      }

      await onCreatePostMutationCompletedRef.current(post);
    },
    onError: (error, clientOptions) => {
      dismissPublishProgressToast();
      revertPublishOptimismIfNeeded();
      const recoveryId = clientOptions?.context?.publishRecoveryId;
      onError(
        error as ApolloClientError,
        typeof recoveryId === "string" ? recoveryId : null
      );
    }
  });

  const mutateCreatePost = useCallback(
    (variables: CreatePostMutationVariables) =>
      createPostMutation({
        context: { publishRecoveryId: recoveryIdForVariables(variables) },
        variables
      }),
    [createPostMutation]
  );

  const handlePostRuleTransactionLifecycle = useCallback(
    async (
      transactionData: Parameters<
        typeof handleTransactionLifecycle
      >[0]["transactionData"]
    ) => {
      const basePlan = postRulePlanRef.current;

      if (!basePlan) {
        return handleTransactionLifecycle({
          onCompleted: onCompletedWithTransaction,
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
        return;
      }

      const plan = {
        ...verified,
        context: withResolvedCreatePostFeed(verified.context, transactionRaw)
      };
      postRulePlanRef.current = plan;

      if (plan.alreadyPrepaid) {
        usedPostRulePrepayRef.current = true;
        return handleTransactionLifecycle({
          onCompleted: onCompletedWithTransaction,
          onError,
          transactionData
        });
      }

      const canMergeWithoutResign =
        canMergePostRulePrepayIntoLensTransaction(transactionData);

      if (canMergeWithoutResign) {
        usedPostRulePrepayRef.current = true;
        return handleTransactionLifecycle({
          onCompleted: onCompletedWithTransaction,
          onError,
          transactionData: mergePostRulePaymentIntoLensTransactionRequest(
            transactionData,
            plan.context
          )
        });
      }

      // A prefilled signature only covers the API's original calldata, so it has
      // to be dropped once the prepay is merged in. Doing that keeps the API's
      // paymaster, so gas is sponsored by Lens instead of needing Orb or a
      // funded EOA. Applies to profile posts and feed (group) posts alike.
      if (
        isV2OriginalPostRuleContext(plan.context) &&
        canDecodeLensAccountTransactionForPostRuleMerge(transactionData)
      ) {
        usedPostRulePrepayRef.current = true;
        return handleTransactionLifecycle({
          onCompleted: onCompletedWithTransaction,
          onError,
          transactionData: mergePostRulePaymentIntoLensTransactionRequest(
            transactionData,
            plan.context,
            { stripCustomSignature: true }
          )
        });
      }

      if (!canPrepaidOriginalPostOnFeed(plan.context.feedAddress)) {
        // Unwrapped feed call: the fee rides on the call value.
        if (
          isV2OriginalPostRuleContext(plan.context) &&
          canMergePostRulePaymentIntoDirectFeedTransaction(transactionData)
        ) {
          usedPostRulePrepayRef.current = true;
          return handleTransactionLifecycle({
            onCompleted: onCompletedWithTransaction,
            onError,
            transactionData:
              mergePostRuleHelperValueIntoDirectFeedTransactionRequest(
                transactionData,
                plan.context,
                { stripCustomSignature: true }
              )
          });
        }

        const typename =
          transactionData &&
          typeof transactionData === "object" &&
          "__typename" in transactionData
            ? String(transactionData.__typename)
            : undefined;
        const reason =
          transactionData &&
          typeof transactionData === "object" &&
          "reason" in transactionData &&
          typeof transactionData.reason === "string"
            ? transactionData.reason
            : undefined;

        console.error(`${CREATE_POST_LOG} original post prepaid skipped`, {
          feed: plan.context.feedAddress,
          group: plan.context.group,
          reason,
          typename
        });

        dismissPublishProgressToast();
        revertPublishOptimismIfNeeded();
        usedPostRulePrepayRef.current = false;
        postRulePlanRef.current = null;

        if (typename === "TransactionWillFail") {
          return handleTransactionLifecycle({
            onCompleted: onCompletedWithTransaction,
            onError,
            transactionData
          });
        }

        onError(
          {
            message: reason || ERRORS.SomethingWentWrong,
            name: "CreatePost"
          } as ApolloClientError,
          recoveryIdForVariables(postRuleMutationVariablesRef.current)
        );
        return;
      }

      try {
        await executeSeparatePostRulePrepay(plan.context, {
          prepayPayer,
          silent: true,
          transactionRaw
        });
        postRulePlanRef.current = { ...plan, alreadyPrepaid: true };
        usedPostRulePrepayRef.current = true;
      } catch (error) {
        dismissPublishProgressToast();
        revertPublishOptimismIfNeeded();
        console.error(`${CREATE_POST_LOG} separate post-rule prepay failed`, {
          feed: plan.context.feedAddress,
          group: plan.context.group,
          ...formatErrorForLog(error)
        });
        // One report: onError toasts (insufficient balance shares the
        // top-up toast's id) and hands the draft back for a retry.
        onError(
          error instanceof Error
            ? ({
                message: error.message,
                name: "CreatePost"
              } as ApolloClientError)
            : ({
                message: ERRORS.SomethingWentWrong,
                name: "CreatePost"
              } as ApolloClientError)
        );
        usedPostRulePrepayRef.current = false;
        postRulePlanRef.current = null;
        return;
      }

      const retryVariables = postRuleMutationVariablesRef.current;
      if (!retryVariables) {
        usedPostRulePrepayRef.current = false;
        postRulePlanRef.current = null;
        onError({
          message: ERRORS.SomethingWentWrong,
          name: "CreatePost"
        } as ApolloClientError);
        return;
      }

      suppressPostRuleOnCompletedRef.current = true;

      try {
        const { data } = await mutateCreatePost(retryVariables);

        if (!data?.post) {
          usedPostRulePrepayRef.current = false;
          postRulePlanRef.current = null;
          onError({
            message: ERRORS.SomethingWentWrong,
            name: "CreatePost"
          } as ApolloClientError);
          return;
        }

        if (data.post.__typename === "PostResponse") {
          const recoveryId = recoveryIdForVariables(retryVariables);

          if (recoveryId) {
            bindPublishRecovery(recoveryId, data.post.hash);
          }

          return onCompletedWithTransaction(data.post.hash);
        }

        return handlePostRuleTransactionLifecycle(data.post);
      } catch (error) {
        usedPostRulePrepayRef.current = false;
        postRulePlanRef.current = null;
        onError(error as ApolloClientError);
      }
    },
    [
      currentAccount?.address,
      dismissPublishProgressToast,
      executeSeparatePostRulePrepay,
      handleTransactionLifecycle,
      hydrateAlreadyPrepaid,
      mutateCreatePost,
      onCompletedWithTransaction,
      onError,
      revertPublishOptimismIfNeeded,
      t
    ]
  );

  const handleCreatePostMutationCompleted = useCallback(
    async (post: CreatePostMutation["post"]) => {
      const pendingHydration = postRulePlanHydrationRef.current;

      if (pendingHydration) {
        postRulePlanHydrationRef.current = null;
        const hydrated = await pendingHydration;

        if (hydrated.kind === "postRule" && postRulePlanRef.current) {
          postRulePlanRef.current = hydrated;
          usedPostRulePrepayRef.current = hydrated.alreadyPrepaid;
        }
      }

      if (post.__typename === "PostResponse") {
        const plan = postRulePlanRef.current;
        const prepaid =
          usedPostRulePrepayRef.current || Boolean(plan?.alreadyPrepaid);

        if (isV2OriginalPostRuleContext(plan?.context) && !prepaid) {
          console.error(
            `${CREATE_POST_LOG} PostResponse without V2 prepaid; skipping Action Hub`
          );
          usedPostRulePrepayRef.current = true;
        }

        return onCompletedWithTransaction(post.hash);
      }

      if (postRulePlanRef.current) {
        return handlePostRuleTransactionLifecycle(post);
      }

      return await handleTransactionLifecycle({
        onCompleted: onCompletedWithTransaction,
        onError,
        transactionData: post
      });
    },
    [
      handlePostRuleTransactionLifecycle,
      handleTransactionLifecycle,
      onCompletedWithTransaction,
      onError
    ]
  );

  onCreatePostMutationCompletedRef.current = handleCreatePostMutationCompleted;

  const createPost = useCallback(
    async (options: {
      pendingPoll?: PollCreateParams | null;
      pendingPreview?: CreatePostPendingPreview;
      variables: CreatePostMutationVariables;
    }) => {
      pendingPublicationIdRef.current = null;
      usedPostRulePrepayRef.current = false;
      postRulePlanRef.current = null;
      postRulePlanHydrationRef.current = null;
      postRuleMutationVariablesRef.current = null;
      publishFeeAttemptedRef.current = false;
      publishFeeQueuedRef.current = false;
      chainConfirmedRef.current = false;
      publishToastSettledRef.current = false;
      clearPublishDelayNoticeTimer();
      publishReceiptPostIdRef.current = null;
      publishIndexedCommentPostIdRef.current = null;
      commentPublishFinalizedRef.current = false;
      pendingPollRef.current = options.pendingPoll ?? null;
      pollAttachAttemptedRef.current = false;
      const targetPost = commentOn ?? quoteOf;
      const publishFeeAction = isComment
        ? SocialPaymentActionType.COMMENT
        : isQuote
          ? SocialPaymentActionType.QT
          : SocialPaymentActionType.POST;
      const isPlainPost = !isComment && !isQuote;
      const interactionContext =
        targetPost && currentAccount?.address
          ? getSocialPaymentRuleContext(
              targetPost,
              publishFeeAction,
              currentAccount.address
            )
          : null;
      const publishFeeWei = isPlainPost
        ? getSocialPaymentPostRuleV2FeeWei()
        : interactionContext
          ? getSocialPaymentPostRuleFeeWei(interactionContext)
          : undefined;

      // Start the on-chain `hasPrepaid` read now so it overlaps the balance
      // check (and, for comments/quotes, the Lens mutation) instead of adding
      // another serial RPC round trip before the publish starts.
      const interactionPlan =
        targetPost && currentAccount?.address
          ? resolvePostRulePrepayPlan(
              targetPost,
              isComment
                ? SocialPaymentActionType.COMMENT
                : SocialPaymentActionType.QT,
              currentAccount.address
            )
          : null;
      const interactionHydration =
        interactionPlan?.kind === "postRule"
          ? preparePostRulePlanBeforeMutation(interactionPlan)
          : null;
      const originalPostContext =
        isPlainPost && currentAccount?.address
          ? getOriginalPostSocialPaymentRuleContext(
              typeof options.variables.request.feed === "string" &&
                isAddress(options.variables.request.feed)
                ? (options.variables.request.feed as Address)
                : null,
              currentAccount.address as Address,
              readSocialPaymentGroupAddressFromCreatePostRequest(
                options.variables.request
              )
            )
          : null;
      const originalPostPlan: PostRulePlan | null = originalPostContext
        ? {
            alreadyPrepaid: false,
            context: originalPostContext,
            kind: "postRule",
            processingParams: []
          }
        : null;
      const originalPostHydration = originalPostPlan
        ? preparePostRulePlanBeforeMutation(originalPostPlan)
        : null;

      const canPayPublishFee = await ensureLensAccountCanPaySocialPaymentFee(
        publishFeeAction,
        {
          feeWei: publishFeeWei
        }
      );

      if (!canPayPublishFee) {
        trackFunnel("fee_blocked", { action: publishKind });
        onError({
          message: WALLET_ERRORS.INSUFFICIENT_LENS_ACCOUNT_BALANCE,
          name: "CreatePost"
        } as ApolloClientError);
        return;
      }

      if (publishProgressToastIdRef.current == null) {
        showPublishProgressToast();
      }
      // Release the composer as soon as publish starts. The returned id keeps
      // this attempt's draft separate from the next one.
      const recoveryId = onCompleted();

      if (options.pendingPreview && currentAccount) {
        const feedRaw = options.variables.request.feed;
        pendingPublicationIdRef.current = addPendingPublication({
          attachments: options.pendingPreview.attachments,
          author: currentAccount,
          content: options.pendingPreview.content,
          feedAddress: typeof feedRaw === "string" ? feedRaw : null,
          kind: isComment ? "comment" : isQuote ? "quote" : "post",
          parentPostId: commentOn ? String(commentOn.id) : null,
          quotedPost: quoteOf ?? null,
          repostOf: null
        });
      }

      if (typeof recoveryId === "string") {
        rememberRecoveryForVariables(options.variables, recoveryId);
      }

      if (targetPost) {
        if (interactionPlan?.kind === "postRule" && interactionHydration) {
          // The request only carries `processingParams` (independent of the
          // prepaid flag), so the mutation goes out without waiting for the
          // read; the completion handler awaits it before choosing merge,
          // separate prepay or no payment.
          postRulePlanRef.current = interactionPlan;
          usedPostRulePrepayRef.current = false;
          postRulePlanHydrationRef.current = interactionHydration;

          const request = { ...options.variables.request };

          if (isComment && commentOn) {
            request.commentOn = {
              post: commentOn.id,
              postRulesProcessingParams: interactionPlan.processingParams
            };
          }

          if (isQuote && quoteOf) {
            request.quoteOf = {
              post: quoteOf.id,
              postRulesProcessingParams: interactionPlan.processingParams
            };
          }

          const variables = { request };
          const recoveryId = recoveryIdForVariables(options.variables);

          if (recoveryId) {
            rememberRecoveryForVariables(variables, recoveryId);
          }

          postRuleMutationVariablesRef.current = variables;

          applyPublishOptimismIfNeeded();
          return mutateCreatePost(variables);
        }
      }

      if (isPlainPost && currentAccount?.address) {
        if (originalPostHydration) {
          const ensured = await originalPostHydration;

          if (ensured.kind === "aborted") {
            dismissPublishProgressToast();
            revertPublishOptimismIfNeeded();
            return;
          }

          if (ensured.kind === "postRule") {
            let plan = ensured;

            if (
              !plan.alreadyPrepaid &&
              canPrepaidOriginalPostOnFeed(ensured.context.feedAddress)
            ) {
              try {
                await executeSeparatePostRulePrepay(plan.context, {
                  silent: true
                });
                plan = { ...plan, alreadyPrepaid: true };
              } catch (error) {
                dismissPublishProgressToast();
                revertPublishOptimismIfNeeded();
                console.error(
                  `${CREATE_POST_LOG} original post prepaid-first failed`,
                  {
                    feed: plan.context.feedAddress,
                    group: plan.context.group,
                    ...formatErrorForLog(error)
                  }
                );
                onError(
                  error instanceof Error
                    ? ({
                        message: error.message,
                        name: "CreatePost"
                      } as ApolloClientError)
                    : ({
                        message: ERRORS.SomethingWentWrong,
                        name: "CreatePost"
                      } as ApolloClientError)
                );
                return;
              }
            }

            postRulePlanRef.current = plan;
            usedPostRulePrepayRef.current = plan.alreadyPrepaid;
            const variables = { request: options.variables.request };
            const recoveryId = recoveryIdForVariables(options.variables);

            if (recoveryId) {
              rememberRecoveryForVariables(variables, recoveryId);
            }

            postRuleMutationVariablesRef.current = variables;
            applyPublishOptimismIfNeeded();
            return mutateCreatePost(variables);
          }
        }
      }

      applyPublishOptimismIfNeeded();
      return mutateCreatePost(options.variables);
    },
    [
      applyPublishOptimismIfNeeded,
      clearPublishDelayNoticeTimer,
      commentOn,
      currentAccount?.address,
      dismissPublishProgressToast,
      ensureLensAccountCanPaySocialPaymentFee,
      executeSeparatePostRulePrepay,
      isComment,
      isQuote,
      mutateCreatePost,
      onCompleted,
      onError,
      preparePostRulePlanBeforeMutation,
      quoteOf,
      resolvePostRulePrepayPlan,
      revertPublishOptimismIfNeeded,
      showPublishProgressToast,
      t
    ]
  );

  return { createPost, dismissPublishProgressToast, showPublishProgressToast };
};

export default useCreatePost;
