import type { ApolloClient } from "@apollo/client";
import type { Address } from "viem";
import {
  INDEXER_POLL_FEE_RESUME_TIMEOUT_MS,
  INDEXER_POLL_INITIAL_DELAY_MS,
  INDEXER_POLL_MAX_DELAY_MS
} from "@/helpers/indexerPollBackoff";
import { resolveFeedAddressFromIndexedPost } from "@/helpers/pendingSocialPaymentFee/isIndexedPostSocialPaymentFeeSettled";
import {
  logIndexedPostLookupDiagnostics,
  parseIndexedPostLookupResult
} from "@/helpers/publish/fetchIndexedPostForPublishPoll";
import {
  fetchLensIndexerLagMs,
  isLensIndexerLagging
} from "@/helpers/publish/lensIndexerLag";
import {
  SocialPaymentActionType,
  type SocialPaymentActionType as SocialPaymentActionTypeValue
} from "@/helpers/socialPaymentAction";
import {
  redirectSelfPayoutToTreasury,
  resolveSocialPaymentPayoutAuthorForPayer
} from "@/helpers/socialPaymentPostRule";
import type { IndexedPublicationForSocialPaymentFee } from "@/hooks/useSocialPaymentFeeAfterIndexedPost";
import type { PostQuery } from "@/indexer/generated";
import { PostDocument } from "@/indexer/generated";
import type { PendingSocialPaymentFeeRecord } from "@/store/persisted/usePendingSocialPaymentFeeStore";
import {
  migratePendingSocialPaymentFeePostId,
  pendingSocialPaymentFeeStore
} from "@/store/persisted/usePendingSocialPaymentFeeStore";

const FEE_RESUME_LOG = "[Hey SocialPayment: fee resume lookup]";

type IndexedPost = NonNullable<PostQuery["post"]>;

type FeeResumePostLookupSource = "postId" | "txHash" | "none";

interface FeeResumePostLookupResult {
  graphQLErrorMessages: string[];
  post: IndexedPost | null;
  source: FeeResumePostLookupSource;
}

const lookupPost = async (
  apolloClient: ApolloClient<unknown>,
  lookup: "postId" | "txHash",
  request: { post?: string; txHash?: string }
): Promise<FeeResumePostLookupResult> => {
  const result = await apolloClient.query({
    errorPolicy: "all",
    fetchPolicy: "network-only",
    query: PostDocument,
    variables: { request }
  });

  const parsed = parseIndexedPostLookupResult(result);
  logIndexedPostLookupDiagnostics(FEE_RESUME_LOG, lookup, request, parsed);

  return {
    graphQLErrorMessages: parsed.graphQLErrorMessages,
    post: parsed.post,
    source: lookup
  };
};

export const fetchIndexedPostForFeeResume = async (
  apolloClient: ApolloClient<unknown>,
  record: Pick<PendingSocialPaymentFeeRecord, "createPostTxHash" | "postId">
): Promise<FeeResumePostLookupResult> => {
  if (record.createPostTxHash) {
    const byTxHash = await lookupPost(apolloClient, "txHash", {
      txHash: record.createPostTxHash
    });

    if (byTxHash.post) {
      console.info(`${FEE_RESUME_LOG} post resolved by createPostTxHash`, {
        createPostTxHash: record.createPostTxHash,
        postId: record.postId,
        resolvedPostId: String(byTxHash.post.id),
        typename: byTxHash.post.__typename
      });
      return byTxHash;
    }

    const byPostId = await lookupPost(apolloClient, "postId", {
      post: record.postId
    });

    if (byPostId.post) {
      console.info(`${FEE_RESUME_LOG} post resolved by postId`, {
        postId: record.postId,
        typename: byPostId.post.__typename
      });
      return byPostId;
    }

    return {
      graphQLErrorMessages: [
        ...byTxHash.graphQLErrorMessages,
        ...byPostId.graphQLErrorMessages
      ],
      post: null,
      source: "none"
    };
  }

  const byPostId = await lookupPost(apolloClient, "postId", {
    post: record.postId
  });

  if (byPostId.post) {
    console.info(`${FEE_RESUME_LOG} post resolved by postId`, {
      postId: record.postId,
      typename: byPostId.post.__typename
    });
    return byPostId;
  }

  return {
    graphQLErrorMessages: byPostId.graphQLErrorMessages,
    post: null,
    source: "none"
  };
};

export const pollIndexedPostForFeeResume = async (
  apolloClient: ApolloClient<unknown>,
  record: Pick<PendingSocialPaymentFeeRecord, "createPostTxHash" | "postId">,
  timeout = INDEXER_POLL_FEE_RESUME_TIMEOUT_MS
): Promise<FeeResumePostLookupResult> => {
  let delay = INDEXER_POLL_INITIAL_DELAY_MS;
  const startTime = Date.now();
  let lastResult = await fetchIndexedPostForFeeResume(apolloClient, record);

  if (lastResult.post) {
    return lastResult;
  }

  // A stalled Lens indexer cannot surface the post within this short window;
  // return the miss now. The record stays `indexer_timeout` and is resumed
  // again after its grace period, as it would be after a full poll.
  if (isLensIndexerLagging(await fetchLensIndexerLagMs())) {
    console.info(
      `${FEE_RESUME_LOG} Lens indexer is lagging; fee resume poll skipped`,
      { createPostTxHash: record.createPostTxHash, postId: record.postId }
    );
    return lastResult;
  }

  while (Date.now() - startTime < timeout) {
    await new Promise((resolve) => setTimeout(resolve, delay));
    delay = Math.min(delay * 2, INDEXER_POLL_MAX_DELAY_MS);

    lastResult = await fetchIndexedPostForFeeResume(apolloClient, record);

    if (lastResult.post) {
      console.info(`${FEE_RESUME_LOG} post resolved during fee resume poll`, {
        createPostTxHash: record.createPostTxHash,
        elapsedMs: Date.now() - startTime,
        postId: record.postId,
        resolvedPostId: String(lastResult.post.id),
        source: lastResult.source
      });
      return lastResult;
    }
  }

  console.info(
    `${FEE_RESUME_LOG} fee resume poll exhausted without indexer post`,
    {
      createPostTxHash: record.createPostTxHash,
      elapsedMs: Date.now() - startTime,
      postId: record.postId,
      timeout
    }
  );

  return lastResult;
};

export const resolveOriginalAuthorForFeeBatch = (
  indexedPost: IndexedPublicationForSocialPaymentFee,
  action: SocialPaymentActionTypeValue,
  fallback?: Address,
  payerAddress?: string | null
): Address | undefined => {
  if (action === SocialPaymentActionType.REPOST) {
    if (indexedPost.__typename === "Repost") {
      return (
        resolveSocialPaymentPayoutAuthorForPayer(
          indexedPost.repostOf,
          payerAddress
        ) ??
        redirectSelfPayoutToTreasury(fallback ?? null, payerAddress) ??
        fallback
      );
    }
  }

  if (action === SocialPaymentActionType.COMMENT) {
    if (indexedPost.__typename === "Post") {
      return (
        resolveSocialPaymentPayoutAuthorForPayer(
          indexedPost.commentOn,
          payerAddress
        ) ??
        redirectSelfPayoutToTreasury(fallback ?? null, payerAddress) ??
        fallback
      );
    }
  }

  if (action === SocialPaymentActionType.QT) {
    if (indexedPost.__typename === "Post") {
      return (
        resolveSocialPaymentPayoutAuthorForPayer(
          indexedPost.quoteOf,
          payerAddress
        ) ??
        redirectSelfPayoutToTreasury(fallback ?? null, payerAddress) ??
        fallback
      );
    }
  }

  return (
    redirectSelfPayoutToTreasury(fallback ?? null, payerAddress) ?? fallback
  );
};

export const validateIndexedPostForFeeResume = (
  indexedPost: IndexedPublicationForSocialPaymentFee,
  record: Pick<PendingSocialPaymentFeeRecord, "feedAddress" | "postId">
): { feedAddress?: Address; valid: boolean; reason?: string } => {
  const feedAddress = resolveFeedAddressFromIndexedPost(indexedPost);

  if (!feedAddress) {
    return {
      reason: "missing_feed_address",
      valid: false
    };
  }

  if (
    record.feedAddress &&
    record.feedAddress.toLowerCase() !== feedAddress.toLowerCase()
  ) {
    console.warn(
      `${FEE_RESUME_LOG} feedAddress mismatch between pending record and indexer`,
      {
        indexerFeedAddress: feedAddress,
        pendingFeedAddress: record.feedAddress,
        postId: record.postId
      }
    );
  }

  return { feedAddress, valid: true };
};

export const resolveCanonicalPublicationIdForFee = (
  indexedPost: IndexedPublicationForSocialPaymentFee | null,
  recordPostId: string
): string => {
  if (indexedPost) {
    return String(indexedPost.id);
  }

  return recordPostId;
};

export const syncPendingFeeRecordToCanonicalPostId = (
  record: PendingSocialPaymentFeeRecord,
  canonicalPostId: string
): PendingSocialPaymentFeeRecord => {
  if (
    normalizeCanonicalPostId(record.postId) ===
    normalizeCanonicalPostId(canonicalPostId)
  ) {
    return record;
  }

  migratePendingSocialPaymentFeePostId(record.postId, canonicalPostId);

  return {
    ...record,
    heyReceiptPostId: record.heyReceiptPostId ?? record.postId,
    postId: canonicalPostId
  };
};

const normalizeCanonicalPostId = (postId: string) => postId.toLowerCase();

export const migratePendingFeeForIndexedPublication = (
  createPostTxHash: string,
  canonicalPostId: string
): PendingSocialPaymentFeeRecord | null => {
  const normalizedTxHash = createPostTxHash.toLowerCase();
  const { pendingByPostId } = pendingSocialPaymentFeeStore.getState();
  const match = Object.values(pendingByPostId).find(
    (record) =>
      record.createPostTxHash.toLowerCase() === normalizedTxHash &&
      normalizeCanonicalPostId(record.postId) !==
        normalizeCanonicalPostId(canonicalPostId)
  );

  if (!match) {
    return null;
  }

  return syncPendingFeeRecordToCanonicalPostId(match, canonicalPostId);
};
