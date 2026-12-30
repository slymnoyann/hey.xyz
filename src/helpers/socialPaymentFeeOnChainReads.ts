import type { Address, PublicClient } from "viem";
import { isAddress } from "viem";
import { CONTRACTS } from "@/data/contracts";
import {
  MULTICALL_AUTHOR_SOCIAL_PAYMENT_CHUNK,
  MULTICALL_PARALLEL_WAVE_SIZE,
  runChunkedTasksInParallelWaves
} from "@/helpers/multicallChunkedExecution";
import { isCommentPost } from "@/helpers/postHelpers";
import { SOCIAL_PAYMENT_AUTHOR_EARNINGS_READ_ABI } from "@/helpers/socialPaymentActionAbi";
import {
  SocialPaymentActionType,
  type SocialPaymentActionType as SocialPaymentFeeKind
} from "@/helpers/socialPaymentActionTypes";
import { hubExecutedPostIdSetHasPublication } from "@/helpers/socialPaymentHubExecutedPostIds";
import { settlementMapHasPaymentForPublication } from "@/helpers/socialPaymentSettlementWeiMap";
import type { PostFragment } from "@/indexer/generated";

export { MULTICALL_AUTHOR_SOCIAL_PAYMENT_CHUNK } from "@/helpers/multicallChunkedExecution";

export const feedPostPairKey = (feedAddress: Address, postId: bigint): string =>
  `${feedAddress.toLowerCase()}:${postId.toString()}`;

const inferSocialPaymentFeeKindFromLensPost = (post: {
  __typename?: string;
  commentOn?: unknown;
  id?: unknown;
  quoteOf?: unknown;
  root?: { id?: unknown } | null;
}): SocialPaymentFeeKind => {
  if (isCommentPost(post)) {
    return SocialPaymentActionType.COMMENT;
  }
  if (post.quoteOf) {
    return SocialPaymentActionType.QT;
  }
  return SocialPaymentActionType.POST;
};

export const inferSocialPaymentFeeKindFromAnyPost = (post: {
  __typename?: string;
  commentOn?: unknown;
  quoteOf?: unknown;
}): SocialPaymentFeeKind => {
  if (post.__typename === "Repost") {
    return SocialPaymentActionType.REPOST;
  }
  return inferSocialPaymentFeeKindFromLensPost(post);
};

/** Mirrors `SocialPaymentActionUpgradeable._canonicalPayoutPostId` payout key used in events / storage. */
const canonicalChainPostIdFromPost = (post: PostFragment): bigint => {
  const selfId = tryPublicationIdToBigInt(post.id) ?? 0n;
  const rootRaw = post.root?.id;
  const rootParsed =
    rootRaw !== undefined && rootRaw !== null
      ? tryPublicationIdToBigInt(rootRaw)
      : selfId;
  const rootId = rootParsed ?? selfId;
  if (
    post.quoteOf &&
    rootId === selfId &&
    post.quoteOf.id !== undefined &&
    post.quoteOf.id !== null
  ) {
    const qRootRaw = post.quoteOf.root?.id;
    if (qRootRaw !== undefined && qRootRaw !== null) {
      return tryPublicationIdToBigInt(qRootRaw) ?? selfId;
    }
    return tryPublicationIdToBigInt(post.quoteOf.id) ?? selfId;
  }
  return rootId;
};

interface SocialPaymentSettlementContext {
  feedAddress: Address;
  settlementPostIds: readonly bigint[];
}

interface IndexedSocialPaymentActionExecutionInput {
  operations?: {
    hasExecutedSocialPaymentAction?: boolean;
  } | null;
}

export const getIndexedSocialPaymentActionExecution = (
  post: unknown
): boolean | null => {
  if (!post || typeof post !== "object" || !("operations" in post)) {
    return null;
  }

  const { operations } = post as IndexedSocialPaymentActionExecutionInput;
  const hasExecutedSocialPaymentAction =
    operations?.hasExecutedSocialPaymentAction;
  return typeof hasExecutedSocialPaymentAction === "boolean"
    ? hasExecutedSocialPaymentAction
    : null;
};

const getSocialPaymentSettlementContextFromPost = (
  post: PostFragment,
  executingPublicationId: bigint
): SocialPaymentSettlementContext | null => {
  const addr = post.feed?.address;
  if (typeof addr !== "string" || !isAddress(addr)) {
    return null;
  }
  const canon = canonicalChainPostIdFromPost(post);
  const settlementPostIds =
    canon === executingPublicationId
      ? [canon]
      : [canon, executingPublicationId];
  return { feedAddress: addr as Address, settlementPostIds };
};

export const tryPublicationIdToBigInt = (id: unknown): bigint | null => {
  try {
    return BigInt(String(id));
  } catch {
    return null;
  }
};

export const getSocialPaymentFeeGateContextFromPost = (
  post: PostFragment,
  executingPublicationId: bigint,
  actionType: SocialPaymentFeeKind
): SocialPaymentSettlementContext | null => {
  const addr = post.feed?.address;
  if (typeof addr !== "string" || !isAddress(addr)) {
    return null;
  }
  if (
    actionType === SocialPaymentActionType.COMMENT ||
    actionType === SocialPaymentActionType.REPOST
  ) {
    return {
      feedAddress: addr as Address,
      settlementPostIds: [executingPublicationId]
    };
  }
  return getSocialPaymentSettlementContextFromPost(
    post,
    executingPublicationId
  );
};

interface SocialPaymentFeeGateSettledOptions {
  /** GraphQL `hasExecutedSocialPaymentAction` when available (indexer). */
  indexedActionExecuted?: boolean | null;
}

/**
 * Fee gate activity: Action Hub execution or a PaymentProcessed log for any of the
 * given publication ids. Does not require full author/treasury wei settlement.
 */
const hasSocialPaymentFeeActivityOnChain = (
  settlementMap: Map<string, { authorWei: bigint; treasuryWei: bigint }>,
  hubExecutedPostIds: Set<string>,
  feedAddress: Address,
  settlementPostIds: readonly bigint[]
): boolean => {
  for (const postId of settlementPostIds) {
    if (
      hubExecutedPostIdSetHasPublication(
        hubExecutedPostIds,
        feedAddress,
        postId
      )
    ) {
      return true;
    }

    if (
      settlementMapHasPaymentForPublication(settlementMap, feedAddress, postId)
    ) {
      return true;
    }
  }

  return false;
};

/**
 * Comment gate: show when this publication id ran Social Payment via the Action Hub,
 * or when PaymentProcessed settled on this id. Does not inherit root/sibling settlement.
 */
const isCommentSocialPaymentFeeGateSettled = (
  settlementMap: Map<string, { authorWei: bigint; treasuryWei: bigint }>,
  hubExecutedPostIds: Set<string>,
  feedAddress: Address,
  commentPublicationId: bigint,
  options?: SocialPaymentFeeGateSettledOptions
): boolean => {
  if (options?.indexedActionExecuted === true) {
    return true;
  }

  return hasSocialPaymentFeeActivityOnChain(
    settlementMap,
    hubExecutedPostIds,
    feedAddress,
    [commentPublicationId]
  );
};

/**
 * Repost gate: only the repost publication id counts. Does not inherit settlement or
 * author earnings on the mirrored post (e.g. from comments on the original).
 */
const isRepostSocialPaymentFeeGateSettled = (
  settlementMap: Map<string, { authorWei: bigint; treasuryWei: bigint }>,
  hubExecutedPostIds: Set<string>,
  feedAddress: Address,
  repostPublicationId: bigint,
  options?: SocialPaymentFeeGateSettledOptions
): boolean => {
  if (options?.indexedActionExecuted === true) {
    return true;
  }

  return hasSocialPaymentFeeActivityOnChain(
    settlementMap,
    hubExecutedPostIds,
    feedAddress,
    [repostPublicationId]
  );
};

export const isSocialPaymentFeeGateSettled = (
  actionType: SocialPaymentFeeKind,
  settlementMap: Map<string, { authorWei: bigint; treasuryWei: bigint }>,
  hubExecutedPostIds: Set<string>,
  feedAddress: Address,
  settlementPostIds: readonly bigint[],
  options?: SocialPaymentFeeGateSettledOptions
): boolean => {
  if (options?.indexedActionExecuted === true) {
    return true;
  }

  if (actionType === SocialPaymentActionType.COMMENT) {
    const commentPublicationId = settlementPostIds[0];
    if (commentPublicationId === undefined) {
      return false;
    }
    return isCommentSocialPaymentFeeGateSettled(
      settlementMap,
      hubExecutedPostIds,
      feedAddress,
      commentPublicationId,
      options
    );
  }

  if (actionType === SocialPaymentActionType.REPOST) {
    const repostPublicationId = settlementPostIds[0];
    if (repostPublicationId === undefined) {
      return false;
    }
    return isRepostSocialPaymentFeeGateSettled(
      settlementMap,
      hubExecutedPostIds,
      feedAddress,
      repostPublicationId,
      options
    );
  }

  return hasSocialPaymentFeeActivityOnChain(
    settlementMap,
    hubExecutedPostIds,
    feedAddress,
    settlementPostIds
  );
};

export const authorEarningsWeiMapForFeedPostKeys = async (
  client: PublicClient,
  keys: Array<{ feedAddress: Address; postId: bigint }>
): Promise<Map<string, bigint>> => {
  const seen = new Set<string>();
  const deduped: Array<{ feedAddress: Address; postId: bigint }> = [];
  for (const k of keys) {
    const pk = feedPostPairKey(k.feedAddress, k.postId);
    if (seen.has(pk)) {
      continue;
    }
    seen.add(pk);
    deduped.push(k);
  }
  const values = await multicallAuthorEarningsWeiForFeedPosts(client, deduped);
  const map = new Map<string, bigint>();
  deduped.forEach((k, i) => {
    map.set(feedPostPairKey(k.feedAddress, k.postId), values[i] ?? 0n);
  });
  return map;
};

const multicallAuthorEarningsWeiForFeedPosts = async (
  client: PublicClient,
  keys: Array<{ feedAddress: Address; postId: bigint }>
): Promise<bigint[]> => {
  if (keys.length === 0) {
    return [];
  }

  return runChunkedTasksInParallelWaves(
    keys,
    MULTICALL_AUTHOR_SOCIAL_PAYMENT_CHUNK,
    MULTICALL_PARALLEL_WAVE_SIZE,
    async (chunk) => {
      const batch = await client.multicall({
        allowFailure: true,
        contracts: chunk.map((k) => ({
          abi: SOCIAL_PAYMENT_AUTHOR_EARNINGS_READ_ABI,
          address: CONTRACTS.socialPaymentAction,
          args: [k.feedAddress, k.postId],
          functionName: "authorEarningsWeiForFeedPost" as const
        }))
      });

      return batch.map((result) =>
        result.status === "success" ? (result.result as bigint) : 0n
      );
    }
  );
};
