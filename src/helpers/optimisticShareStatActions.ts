import type { ApolloCache } from "@apollo/client";
import {
  type PostShareStatField,
  setPostShareStatsInCache
} from "@/helpers/bumpPostShareStatInCache";
import { holdPostAction, releasePostAction } from "@/helpers/heldPostActions";
import {
  revertPostOperationOptimisticFlag,
  setPostOperationOptimisticFlag
} from "@/helpers/optimisticPostOperationsInCache";
import { POST_SHARE_STATS_VIEW_FRAGMENT } from "@/helpers/postShareStatsFragment";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import type {
  LoggedInPostOperationsFragment,
  PostFragment
} from "@/indexer/generated";
import { optimisticShareStatStore } from "@/store/non-persisted/post/useOptimisticShareStatStore";

export type RepostUndoApplyMode = "inFlightCancel" | "onChainDecrement";

type ShareStatField = Extract<
  PostShareStatField,
  "comments" | "quotes" | "reposts"
>;

const readCachedPostShareCount = (
  cache: ApolloCache<unknown>,
  postId: string,
  field: ShareStatField,
  fallback: number
): number => {
  const postCacheId = cache.identify({ __typename: "Post", id: postId });
  if (!postCacheId) {
    return fallback;
  }

  const cachedPost = cache.readFragment<{
    stats?: {
      comments?: number | null;
      quotes?: number | null;
      reposts?: number | null;
    } | null;
  }>({
    fragment: POST_SHARE_STATS_VIEW_FRAGMENT,
    fragmentName: "PostShareStatsView",
    id: postCacheId,
    returnPartialData: true
  });

  return sanitizePostStatCount(
    Math.max(fallback, cachedPost?.stats?.[field] ?? 0)
  );
};

/**
 * Bluesky-style catch-up: display = server + delta only while the server is
 * still behind the optimistic expected count. Once stats catch up, delta is 0
 * (no double-count with Apollo bumps or refetches).
 */
const resolveExpectedShareCountAfterOptimistic = (
  delta: number,
  baseline: number | undefined,
  fallbackCount = 0
): number => sanitizePostStatCount((baseline ?? fallbackCount) + delta);

export const resolveEffectiveShareDelta = (
  rawCount: number,
  delta: number,
  baseline: number | undefined
): number => {
  if (delta === 0) {
    return 0;
  }

  if (delta > 0) {
    const expectedCount = resolveExpectedShareCountAfterOptimistic(
      delta,
      baseline
    );

    if (rawCount >= expectedCount) {
      return 0;
    }

    if (baseline !== undefined && rawCount > baseline) {
      return 0;
    }

    return delta;
  }

  if (baseline === undefined) {
    return delta;
  }

  const expectedCount = resolveExpectedShareCountAfterOptimistic(
    delta,
    baseline
  );

  if (rawCount <= expectedCount) {
    return 0;
  }

  if (rawCount < baseline) {
    return 0;
  }

  return delta;
};

const resolveExpectedCommentCountAfterOptimistic = (
  commentDelta: number,
  commentBaseline: number | undefined,
  fallbackComments = 0
): number =>
  resolveExpectedShareCountAfterOptimistic(
    commentDelta,
    commentBaseline,
    fallbackComments
  );

export const resolveEffectiveCommentDelta = (
  rawComments: number,
  commentDelta: number,
  commentBaseline: number | undefined
): number => {
  if (commentDelta <= 0) {
    return 0;
  }

  return resolveEffectiveShareDelta(rawComments, commentDelta, commentBaseline);
};

/** Clear optimistic comment delta once Post.stats.comments has caught up. */
export const syncOptimisticCommentWhenSettled = (
  postId: string,
  rawComments: number,
  commentDelta: number,
  commentBaseline: number | undefined
): boolean => {
  if (commentDelta <= 0) {
    return false;
  }

  const expectedCount = resolveExpectedCommentCountAfterOptimistic(
    commentDelta,
    commentBaseline
  );

  if (rawComments < expectedCount) {
    return false;
  }

  holdPostAction(postId, "comments", true, expectedCount);
  optimisticShareStatStore.getState().clearOptimisticComment(postId);
  return true;
};

const finalizeOptimisticSharePublish = (
  cache: ApolloCache<unknown>,
  post: Pick<PostFragment, "__typename" | "id" | "operations" | "stats">,
  field: Exclude<ShareStatField, "comments">
): void => {
  const state = optimisticShareStatStore.getState();
  const delta =
    field === "quotes"
      ? (state.quoteDeltas[post.id] ?? 0)
      : (state.repostDeltas[post.id] ?? 0);
  const baseline =
    field === "quotes"
      ? state.quoteBaselines[post.id]
      : state.repostBaselines[post.id];
  const fallbackCount = sanitizePostStatCount(post.stats?.[field] ?? 0);

  if (field === "quotes") {
    state.clearOptimisticQuote(post.id);
  } else {
    state.clearOptimisticRepost(post.id);
  }

  if (delta <= 0) {
    return;
  }

  const expectedCount = resolveExpectedShareCountAfterOptimistic(
    delta,
    baseline,
    fallbackCount
  );
  holdPostAction(post.id, field, true, expectedCount);
  const cachedCount = readCachedPostShareCount(
    cache,
    post.id,
    field,
    fallbackCount
  );

  if (cachedCount < expectedCount) {
    setPostShareStatsInCache(cache, post.id, { [field]: expectedCount });
  }
};

export const finalizeOptimisticCommentPublish = (
  cache: ApolloCache<unknown>,
  parentPost: Pick<PostFragment, "__typename" | "id" | "operations" | "stats">
): void => {
  const { commentBaselines, commentDeltas, clearOptimisticComment } =
    optimisticShareStatStore.getState();
  const delta = commentDeltas[parentPost.id] ?? 0;
  const fallbackComments = sanitizePostStatCount(
    parentPost.stats?.comments ?? 0
  );

  clearOptimisticComment(parentPost.id);

  if (delta > 0) {
    const expectedCount = resolveExpectedCommentCountAfterOptimistic(
      delta,
      commentBaselines[parentPost.id],
      fallbackComments
    );
    holdPostAction(parentPost.id, "comments", true, expectedCount);
    const cachedComments = readCachedPostShareCount(
      cache,
      parentPost.id,
      "comments",
      fallbackComments
    );

    if (cachedComments < expectedCount) {
      setPostShareStatsInCache(cache, parentPost.id, {
        comments: expectedCount
      });
    }
  }

  setPostOperationOptimisticFlag(
    cache,
    parentPost.operations,
    "hasCommented",
    true
  );
};

export const finalizeOptimisticQuotePublish = (
  cache: ApolloCache<unknown>,
  quotedPost: Pick<PostFragment, "__typename" | "id" | "operations" | "stats">
): void => {
  finalizeOptimisticSharePublish(cache, quotedPost, "quotes");
  setPostOperationOptimisticFlag(
    cache,
    quotedPost.operations,
    "hasQuoted",
    true
  );
};

export const finalizeOptimisticRepostPublish = (
  cache: ApolloCache<unknown>,
  post: Pick<PostFragment, "__typename" | "id" | "operations" | "stats">
): void => {
  finalizeOptimisticSharePublish(cache, post, "reposts");
  setPostOperationOptimisticFlag(cache, post.operations, "hasReposted", true);
};

export const applyOptimisticRepostUndo = (
  cache: ApolloCache<unknown>,
  targetPostId: string,
  operations:
    | Pick<LoggedInPostOperationsFragment, "__typename" | "id">
    | null
    | undefined,
  baselineReposts = 0
): RepostUndoApplyMode => {
  const { repostDeltas, revertOptimisticRepost, adjustOptimisticRepostDelta } =
    optimisticShareStatStore.getState();
  const currentDelta = repostDeltas[targetPostId] ?? 0;

  const mode: RepostUndoApplyMode =
    currentDelta > 0 ? "inFlightCancel" : "onChainDecrement";

  if (mode === "inFlightCancel") {
    revertOptimisticRepost(targetPostId);
    releasePostAction(targetPostId, "reposts");
  } else {
    adjustOptimisticRepostDelta(targetPostId, -1, baselineReposts);
  }

  setPostOperationOptimisticFlag(cache, operations, "hasReposted", false);

  return mode;
};

export const revertOptimisticRepostUndo = (
  cache: ApolloCache<unknown>,
  targetPostId: string,
  operations:
    | Pick<LoggedInPostOperationsFragment, "__typename" | "id">
    | null
    | undefined,
  mode: RepostUndoApplyMode,
  baselineReposts = 0
): void => {
  const { bumpOptimisticRepost, adjustOptimisticRepostDelta } =
    optimisticShareStatStore.getState();

  if (mode === "inFlightCancel") {
    bumpOptimisticRepost(targetPostId, baselineReposts);
  } else {
    adjustOptimisticRepostDelta(targetPostId, 1);
  }

  revertPostOperationOptimisticFlag(cache, operations, "hasReposted");
};

export const finalizeOptimisticRepostUndo = (
  cache: ApolloCache<unknown>,
  targetPostId: string
): void => {
  const { clearOptimisticRepost, repostBaselines, repostDeltas } =
    optimisticShareStatStore.getState();
  const delta = repostDeltas[targetPostId] ?? 0;
  const baseline = repostBaselines[targetPostId];

  if (delta < 0 && baseline !== undefined) {
    const expectedCount = resolveExpectedShareCountAfterOptimistic(
      delta,
      baseline
    );

    holdPostAction(targetPostId, "reposts", false, expectedCount);
    setPostShareStatsInCache(cache, targetPostId, { reposts: expectedCount });
  }

  clearOptimisticRepost(targetPostId);
};

/** Drops a repost/quote delta once the network includes it, then holds it. */
export const settleOptimisticShareDelta = (
  postId: string,
  field: "quotes" | "reposts",
  rawCount: number
): void => {
  const state = optimisticShareStatStore.getState();
  const isRepost = field === "reposts";
  const deltas = isRepost ? state.repostDeltas : state.quoteDeltas;
  const baselines = isRepost ? state.repostBaselines : state.quoteBaselines;
  const delta = deltas[postId] ?? 0;

  if (
    delta === 0 ||
    resolveEffectiveShareDelta(rawCount, delta, baselines[postId]) !== 0
  ) {
    return;
  }

  holdPostAction(postId, field, delta > 0, rawCount);

  if (isRepost) {
    state.clearOptimisticRepost(postId);
  } else {
    state.clearOptimisticQuote(postId);
  }
};
