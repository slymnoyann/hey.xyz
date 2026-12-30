import { useMemo, useSyncExternalStore } from "react";
import { useStore } from "zustand";
import {
  getObservedPostCommentFloor,
  getObservedPostCommentFloorRevision,
  subscribeObservedPostCommentFloor
} from "@/helpers/observedPostCommentFloor";
import {
  resolveEffectiveCommentDelta,
  resolveEffectiveShareDelta
} from "@/helpers/optimisticShareStatActions";
import {
  isPostActionCountCapped,
  POST_ACTION_COUNT_DISPLAY_CAP,
  resolveCappedPostActionCount
} from "@/helpers/postActionCountCap";
import {
  reconcileCommentCountWithStatus,
  sanitizePostStatCount
} from "@/helpers/sanitizePostStatCount";
import type { PostFragment } from "@/indexer/generated";
import { optimisticShareStatStore } from "@/store/non-persisted/post/useOptimisticShareStatStore";

interface PostShareStatsResult {
  comments: number;
  commentsPending: boolean;
  quotes: number;
  quotesPending: boolean;
  reposts: number;
  repostsPending: boolean;
  shares: number;
  sharesPending: boolean;
  tips: number;
  tipsPending: boolean;
}

const resolveAggregateStat = (embedded: number): number => {
  const count = sanitizePostStatCount(embedded);

  if (isPostActionCountCapped(count)) {
    return POST_ACTION_COUNT_DISPLAY_CAP;
  }

  return count;
};

type ShareStatsPost = Pick<PostFragment, "id"> & {
  operations?: {
    hasCommented?: {
      onChain?: boolean | null;
      optimistic?: boolean | null;
    } | null;
  } | null;
  stats?: PostFragment["stats"] | null;
};

/**
 * Share badge counts from Post.stats aggregates plus Bluesky-style optimistic
 * catch-up deltas (suppressed once the server count has caught up), viewer
 * `hasCommented` reconciliation, and observed visible comment floors.
 */
export const usePostShareStats = (
  post: ShareStatsPost | null | undefined
): PostShareStatsResult => {
  const postId = post?.id ?? "";
  const observedCommentFloorRevision = useSyncExternalStore(
    subscribeObservedPostCommentFloor,
    getObservedPostCommentFloorRevision,
    getObservedPostCommentFloorRevision
  );
  const commentDelta = useStore(optimisticShareStatStore, (state) =>
    postId ? (state.commentDeltas[postId] ?? 0) : 0
  );
  const commentBaseline = useStore(optimisticShareStatStore, (state) =>
    postId ? state.commentBaselines[postId] : undefined
  );
  const quoteDelta = useStore(optimisticShareStatStore, (state) =>
    postId ? (state.quoteDeltas[postId] ?? 0) : 0
  );
  const quoteBaseline = useStore(optimisticShareStatStore, (state) =>
    postId ? state.quoteBaselines[postId] : undefined
  );
  const repostDelta = useStore(optimisticShareStatStore, (state) =>
    postId ? (state.repostDeltas[postId] ?? 0) : 0
  );
  const repostBaseline = useStore(optimisticShareStatStore, (state) =>
    postId ? state.repostBaselines[postId] : undefined
  );
  const hasCommented = Boolean(
    post?.operations?.hasCommented?.optimistic ||
      post?.operations?.hasCommented?.onChain
  );

  return useMemo(() => {
    void observedCommentFloorRevision;
    const commentsBase = resolveAggregateStat(post?.stats?.comments ?? 0);
    const quotesBase = resolveAggregateStat(post?.stats?.quotes ?? 0);
    const repostsBase = resolveAggregateStat(post?.stats?.reposts ?? 0);
    const tips = resolveAggregateStat(post?.stats?.tips ?? 0);

    const effectiveCommentDelta = resolveEffectiveCommentDelta(
      commentsBase,
      commentDelta,
      commentBaseline
    );
    const quotes = resolveCappedPostActionCount(
      quotesBase +
        resolveEffectiveShareDelta(quotesBase, quoteDelta, quoteBaseline)
    );
    const reposts = resolveCappedPostActionCount(
      repostsBase +
        resolveEffectiveShareDelta(repostsBase, repostDelta, repostBaseline)
    );
    const commentsWithOptimistic = resolveCappedPostActionCount(
      commentsBase + effectiveCommentDelta
    );
    const observedCommentFloor = getObservedPostCommentFloor(postId);
    const comments = resolveCappedPostActionCount(
      Math.max(
        reconcileCommentCountWithStatus(commentsWithOptimistic, hasCommented),
        observedCommentFloor
      )
    );

    return {
      comments,
      commentsPending: false,
      quotes,
      quotesPending: false,
      reposts,
      repostsPending: false,
      shares: resolveCappedPostActionCount(quotes + reposts),
      sharesPending: false,
      tips,
      tipsPending: false
    };
  }, [
    commentBaseline,
    commentDelta,
    hasCommented,
    observedCommentFloorRevision,
    post?.stats?.comments,
    post?.stats?.quotes,
    post?.stats?.reposts,
    post?.stats?.tips,
    postId,
    quoteBaseline,
    quoteDelta,
    repostBaseline,
    repostDelta
  ]);
};
