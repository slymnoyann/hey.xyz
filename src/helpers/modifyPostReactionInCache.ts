import type { ApolloCache } from "@apollo/client";
import { getStoreKeyName, isReference } from "@apollo/client/utilities";
import {
  invalidateCacheSnapshotMemo,
  setPostReactionStatsInCache
} from "@/helpers/bumpPostShareStatInCache";
import {
  getOptimisticPostReactionCounts,
  getOptimisticPostReactionState,
  type OptimisticPostReactionStatus,
  setOptimisticPostReactionState
} from "@/helpers/optimisticPostReactionState";
import { bumpPostReactionCountsFilterRevision } from "@/helpers/postReactionCountsFilterRevision";
import {
  adjustPostStatCount,
  sanitizePostStatCount
} from "@/helpers/sanitizePostStatCount";
import type { PostFragment } from "@/indexer/generated";
import {
  LoggedInPostOperationsFragmentDoc,
  PostReactionType
} from "@/indexer/generated";

interface ReactionCounts {
  downvotes: number;
  upvotes: number;
}

interface PostReactionStatusSnapshot {
  downvoted: boolean;
  upvoted: boolean;
}

export const reconcileReactionCountsWithStatus = (
  counts: ReactionCounts,
  status?: PostReactionStatusSnapshot | null
): ReactionCounts => {
  if (!status) {
    return counts;
  }

  let upvotes = counts.upvotes;
  let downvotes = counts.downvotes;

  if (status.upvoted && upvotes < 1) {
    upvotes = 1;
  }

  if (status.downvoted && downvotes < 1) {
    downvotes = 1;
  }

  return { downvotes, upvotes };
};

interface ModifyPostReactionInCacheOptions {
  reactionType: PostReactionType;
}

const getReactionState = (
  post: PostFragment,
  reactionType: PostReactionType
): boolean => {
  if (!post.operations) {
    return false;
  }

  if (reactionType === PostReactionType.Upvote) {
    return post.operations.hasUpvoted;
  }

  return post.operations.hasDownvoted;
};

const getOperationField = (
  reactionType: PostReactionType
): "hasUpvoted" | "hasDownvoted" =>
  reactionType === PostReactionType.Upvote ? "hasUpvoted" : "hasDownvoted";

const getStatsField = (
  reactionType: PostReactionType
): "upvotes" | "downvotes" =>
  reactionType === PostReactionType.Upvote ? "upvotes" : "downvotes";

const UPVOTE_REACTIONS_CACHE_KEY = getStoreKeyName("reactions", {
  request: { type: PostReactionType.Upvote }
});

const DOWNVOTE_REACTIONS_CACHE_KEY = getStoreKeyName("reactions", {
  request: { type: PostReactionType.Downvote }
});

type PostStatsFieldModifier =
  | number
  | ((current: number | undefined) => number);

const modifyEmbeddedPostStatsFields = (
  cache: ApolloCache<object>,
  postCacheId: string,
  fields: Record<string, PostStatsFieldModifier>
): void => {
  cache.modify({
    fields: {
      stats(existingStats) {
        if (isReference(existingStats)) {
          cache.modify({
            fields: Object.fromEntries(
              Object.entries(fields).map(([key, value]) => [
                key,
                typeof value === "function"
                  ? value
                  : () => sanitizePostStatCount(value)
              ])
            ),
            id: existingStats.__ref
          });
          return existingStats;
        }

        const resolvedFields = Object.fromEntries(
          Object.entries(fields).map(([key, value]) => {
            if (typeof value !== "function") {
              return [key, sanitizePostStatCount(value)];
            }

            const current = (existingStats as Record<string, unknown>)[key] as
              | number
              | undefined;

            return [key, value(current)];
          })
        );

        return {
          ...(existingStats as Record<string, unknown>),
          __typename: "PostStats",
          ...resolvedFields
        };
      }
    },
    id: postCacheId
  });
};

const getPostCacheId = (
  cache: ApolloCache<object>,
  post: PostFragment
): string | null =>
  cache.identify(post) ??
  cache.identify({ __typename: "Post", id: post.id }) ??
  null;

const computeExclusiveReactionCounts = (
  current: ReactionCounts,
  activeBefore: PostReactionType | null,
  target: PostReactionType | null
): ReactionCounts => {
  let upvotes = current.upvotes;
  let downvotes = current.downvotes;

  if (activeBefore === PostReactionType.Upvote) {
    upvotes = Math.max(0, upvotes - 1);
  }

  if (activeBefore === PostReactionType.Downvote) {
    downvotes = Math.max(0, downvotes - 1);
  }

  if (target === PostReactionType.Upvote) {
    upvotes += 1;
  }

  if (target === PostReactionType.Downvote) {
    downvotes += 1;
  }

  return { downvotes, upvotes };
};

const writePostReactionCountsToCache = (
  cache: ApolloCache<object>,
  post: PostFragment,
  counts: ReactionCounts,
  options?: { bumpFilterRevision?: boolean }
): void => {
  const nextUpvotes = sanitizePostStatCount(counts.upvotes);
  const nextDownvotes = sanitizePostStatCount(counts.downvotes);

  setPostReactionStatsInCache(cache, post.id, {
    downvotes: nextDownvotes,
    upvotes: nextUpvotes
  });

  const optimisticState = getOptimisticPostReactionState(post.id);
  if (optimisticState) {
    writeOptimisticPostReactionState(
      post.id,
      { downvotes: nextDownvotes, upvotes: nextUpvotes },
      optimisticState.status
    );
  }

  if (options?.bumpFilterRevision === false) {
    return;
  }

  bumpPostReactionCountsFilterRevision(post.id);
};

const modifyPostStatCountInCache = (
  cache: ApolloCache<object>,
  post: PostFragment,
  statsField: "upvotes" | "downvotes",
  delta: number
): void => {
  const postCacheId = getPostCacheId(cache, post);
  if (!postCacheId) {
    return;
  }

  const statsFieldKey = statsField;
  const reactionsFieldKey =
    statsField === "upvotes"
      ? UPVOTE_REACTIONS_CACHE_KEY
      : DOWNVOTE_REACTIONS_CACHE_KEY;

  modifyEmbeddedPostStatsFields(cache, postCacheId, {
    [reactionsFieldKey]: (current: number | undefined) =>
      adjustPostStatCount(sanitizePostStatCount(current), delta),
    [statsFieldKey]: (current: number | undefined) =>
      adjustPostStatCount(sanitizePostStatCount(current), delta)
  });
  invalidateCacheSnapshotMemo();
};

export const modifyPostReactionInCache = (
  cache: ApolloCache<object>,
  post: PostFragment,
  nextHasReacted: boolean,
  { reactionType }: ModifyPostReactionInCacheOptions
): void => {
  const previousHasReacted = readPostHasReactedFromCache(
    cache,
    post,
    reactionType
  );
  if (previousHasReacted === nextHasReacted) {
    return;
  }

  if (post.operations) {
    const operationField = getOperationField(reactionType);
    cache.modify({
      fields: { [operationField]: () => nextHasReacted },
      id: cache.identify(post.operations)
    });
  }

  const statsField = getStatsField(reactionType);
  const delta = nextHasReacted ? 1 : -1;
  modifyPostStatCountInCache(cache, post, statsField, delta);
};

const getPostHasReacted = (
  post: PostFragment,
  reactionType: PostReactionType
): boolean => getReactionState(post, reactionType);

export const writePostReactionStatusToCache = (
  cache: ApolloCache<object>,
  post: PostFragment,
  status: { downvoted: boolean; upvoted: boolean }
): void => {
  if (!post.operations) {
    return;
  }

  cache.modify({
    fields: {
      hasDownvoted: () => status.downvoted,
      hasUpvoted: () => status.upvoted
    },
    id: cache.identify(post.operations)
  });
};

const readPostHasReactedFromCache = (
  cache: ApolloCache<object>,
  post: PostFragment,
  reactionType: PostReactionType
): boolean => {
  if (!post.operations) {
    return getPostHasReacted(post, reactionType);
  }

  const operationsId = cache.identify(post.operations);
  if (!operationsId) {
    return getPostHasReacted(post, reactionType);
  }

  try {
    const operations = cache.readFragment<{
      hasDownvoted: boolean;
      hasUpvoted: boolean;
    }>({
      fragment: LoggedInPostOperationsFragmentDoc,
      fragmentName: "LoggedInPostOperations",
      id: operationsId
    });

    if (!operations) {
      return getPostHasReacted(post, reactionType);
    }

    return reactionType === PostReactionType.Upvote
      ? operations.hasUpvoted
      : operations.hasDownvoted;
  } catch {
    return getPostHasReacted(post, reactionType);
  }
};

interface PostReactionCountsCacheRead {
  counts: ReactionCounts;
  fromCache: boolean;
}

const writeOptimisticPostReactionState = (
  postId: string,
  counts: ReactionCounts,
  status: OptimisticPostReactionStatus
): void => {
  setOptimisticPostReactionState(postId, { counts, status });
};

const resolveReactionFieldCount = (
  embeddedCount: number,
  cachedCount: number | undefined,
  optimisticCount: number | undefined
): number => {
  const embedded = sanitizePostStatCount(embeddedCount);
  const cached =
    cachedCount === undefined ? undefined : sanitizePostStatCount(cachedCount);
  const optimistic =
    optimisticCount === undefined
      ? undefined
      : sanitizePostStatCount(optimisticCount);

  if (optimistic === undefined) {
    if (cached !== undefined && cached < embedded) {
      return cached;
    }

    if (cached !== undefined) {
      return sanitizePostStatCount(Math.max(embedded, cached));
    }

    return embedded;
  }

  if (cached !== undefined && cached < optimistic) {
    const deltaFromEmbedded = optimistic - embedded;

    if (deltaFromEmbedded === 0) {
      return cached;
    }

    if (deltaFromEmbedded === 1) {
      return sanitizePostStatCount(cached + 1);
    }

    if (deltaFromEmbedded === -1) {
      return sanitizePostStatCount(Math.max(0, cached - 1));
    }

    if (embedded >= cached) {
      return cached;
    }
  }

  if (cached !== undefined && cached < embedded) {
    const delta = optimistic - embedded;

    if (delta === 0) {
      return cached;
    }

    if (delta === 1) {
      return sanitizePostStatCount(cached + 1);
    }

    if (delta === -1) {
      return sanitizePostStatCount(Math.max(0, cached - 1));
    }
  }

  const verifiedBase =
    cached !== undefined && cached < embedded ? cached : embedded;

  return sanitizePostStatCount(Math.max(verifiedBase, cached ?? 0, optimistic));
};

export const mergeReactionCountSources = (
  fallback: ReactionCounts,
  fromCache: ReactionCounts | null,
  optimistic: ReactionCounts | null
): ReactionCounts => ({
  downvotes: resolveReactionFieldCount(
    fallback.downvotes,
    fromCache?.downvotes,
    optimistic?.downvotes
  ),
  upvotes: resolveReactionFieldCount(
    fallback.upvotes,
    fromCache?.upvotes,
    optimistic?.upvotes
  )
});

export const readPostReactionCountsWithFallback = (
  _cache: ApolloCache<object>,
  post: PostFragment,
  fallback: ReactionCounts,
  status?: PostReactionStatusSnapshot | null
): PostReactionCountsCacheRead => {
  const optimistic = getOptimisticPostReactionCounts(post.id);
  const merged = mergeReactionCountSources(fallback, null, optimistic);

  return {
    counts: reconcileReactionCountsWithStatus(merged, status),
    fromCache: Boolean(optimistic)
  };
};

export const getOppositeReactionType = (
  reactionType: PostReactionType
): PostReactionType =>
  reactionType === PostReactionType.Upvote
    ? PostReactionType.Downvote
    : PostReactionType.Upvote;

export const applyExclusivePostReactionInCache = (
  cache: ApolloCache<object>,
  post: PostFragment,
  reactionType: PostReactionType,
  currentCounts: ReactionCounts,
  activeBefore: PostReactionType | null
): { counts: ReactionCounts; hadOpposite: boolean } => {
  const hadOpposite = activeBefore !== null && activeBefore !== reactionType;
  const counts = computeExclusiveReactionCounts(
    currentCounts,
    activeBefore,
    reactionType
  );

  writePostReactionStatusToCache(cache, post, {
    downvoted: reactionType === PostReactionType.Downvote,
    upvoted: reactionType === PostReactionType.Upvote
  });
  writePostReactionCountsToCache(cache, post, counts);
  writeOptimisticPostReactionState(post.id, counts, {
    downvoted: reactionType === PostReactionType.Downvote,
    upvoted: reactionType === PostReactionType.Upvote
  });

  return { counts, hadOpposite };
};

const revertExclusivePostReactionInCache = (
  cache: ApolloCache<object>,
  post: PostFragment,
  reactionType: PostReactionType,
  hadOpposite: boolean,
  countsAfterApply: ReactionCounts
): ReactionCounts => {
  const oppositeType = getOppositeReactionType(reactionType);
  const counts = computeExclusiveReactionCounts(
    countsAfterApply,
    reactionType,
    hadOpposite ? oppositeType : null
  );

  writePostReactionStatusToCache(cache, post, {
    downvoted: hadOpposite && oppositeType === PostReactionType.Downvote,
    upvoted: hadOpposite && oppositeType === PostReactionType.Upvote
  });
  writePostReactionCountsToCache(cache, post, counts);
  writeOptimisticPostReactionState(post.id, counts, {
    downvoted: hadOpposite && oppositeType === PostReactionType.Downvote,
    upvoted: hadOpposite && oppositeType === PostReactionType.Upvote
  });

  return counts;
};

export const removePostReactionInCache = (
  cache: ApolloCache<object>,
  post: PostFragment,
  reactionType: PostReactionType,
  currentCounts: ReactionCounts
): ReactionCounts => {
  const counts = computeExclusiveReactionCounts(
    currentCounts,
    reactionType,
    null
  );

  writePostReactionStatusToCache(cache, post, {
    downvoted: false,
    upvoted: false
  });
  writePostReactionCountsToCache(cache, post, counts);
  writeOptimisticPostReactionState(post.id, counts, {
    downvoted: false,
    upvoted: false
  });

  return counts;
};

const restorePostReactionInCache = (
  cache: ApolloCache<object>,
  post: PostFragment,
  reactionType: PostReactionType,
  currentCounts: ReactionCounts
): ReactionCounts => {
  const counts = computeExclusiveReactionCounts(
    currentCounts,
    null,
    reactionType
  );

  writePostReactionStatusToCache(cache, post, {
    downvoted: reactionType === PostReactionType.Downvote,
    upvoted: reactionType === PostReactionType.Upvote
  });
  writePostReactionCountsToCache(cache, post, counts);
  writeOptimisticPostReactionState(post.id, counts, {
    downvoted: reactionType === PostReactionType.Downvote,
    upvoted: reactionType === PostReactionType.Upvote
  });

  return counts;
};

export const confirmedReactionToStatus = (
  confirmed: PostReactionType | null
): { downvoted: boolean; upvoted: boolean } => ({
  downvoted: confirmed === PostReactionType.Downvote,
  upvoted: confirmed === PostReactionType.Upvote
});

interface RevertReactionToggleOptimisticStateOptions {
  cache: ApolloCache<object>;
  currentCounts: ReactionCounts;
  isAddAttempt: boolean;
  onBulkStatusUpdate?: (
    postId: string,
    status: { downvoted: boolean; upvoted: boolean }
  ) => void;
  onCoordinatorRestore?: (reactionType: PostReactionType) => void;
  onCoordinatorRevert?: (
    reactionType: PostReactionType,
    hadOpposite: boolean
  ) => void;
  post: PostFragment;
  preToggleStatus: { downvoted: boolean; upvoted: boolean };
  reactionType: PostReactionType;
  hadOpposite?: boolean;
}

export const revertReactionToggleOptimisticState = ({
  cache,
  currentCounts,
  hadOpposite = false,
  isAddAttempt,
  onBulkStatusUpdate,
  onCoordinatorRestore,
  onCoordinatorRevert,
  post,
  preToggleStatus,
  reactionType
}: RevertReactionToggleOptimisticStateOptions): ReactionCounts => {
  const counts = isAddAttempt
    ? revertExclusivePostReactionInCache(
        cache,
        post,
        reactionType,
        hadOpposite,
        currentCounts
      )
    : restorePostReactionInCache(cache, post, reactionType, currentCounts);

  if (isAddAttempt) {
    onCoordinatorRevert?.(reactionType, hadOpposite);
  } else {
    onCoordinatorRestore?.(reactionType);
  }

  onBulkStatusUpdate?.(post.id, preToggleStatus);

  return counts;
};

export type { ReactionCounts };
