import { useCallback, useMemo, useSyncExternalStore } from "react";
import { reconcileReactionCountsWithStatus } from "@/helpers/modifyPostReactionInCache";
import { resolveCappedPostActionCount } from "@/helpers/postActionCountCap";
import {
  getPostReactionCountsFilterRevision,
  subscribePostReactionCountsFilterRevision
} from "@/helpers/postReactionCountsFilterRevision";
import {
  mergePostReactionAggregateWithShadow,
  readPostReactionShadow
} from "@/helpers/postShadow";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import type { PostFragment } from "@/indexer/generated";

interface PostReactionStatsResult {
  /**
   * Inert aggregate: no control renders it, but the shared optimistic-cache
   * maths (`ReactionCounts`) still writes it back so real DOWNVOTE totals are
   * not zeroed in the Apollo cache.
   */
  downvotes: number;
  upvotes: number;
  upvotesPending: boolean;
}

type ReactionStatsPost = Pick<PostFragment, "id"> & {
  operations?: {
    hasUpvoted?: boolean | null;
  } | null;
  stats?: PostFragment["stats"] | null;
};

/**
 * Badge counts from Post.stats aggregates, plus temporary reaction shadow.
 * Shadow stays until network aggregates catch up after a toggle.
 */
export const usePostReactionStats = (
  post: ReactionStatsPost | null | undefined
): PostReactionStatsResult => {
  const postId = post?.id ?? "";
  const subscribeRevision = useCallback(
    (listener: () => void) =>
      subscribePostReactionCountsFilterRevision(postId, listener),
    [postId]
  );
  const readRevision = useCallback(
    () => getPostReactionCountsFilterRevision(postId),
    [postId]
  );
  const reactionRevision = useSyncExternalStore(
    subscribeRevision,
    readRevision,
    readRevision
  );
  const embeddedDownvotes = sanitizePostStatCount(post?.stats?.downvotes);
  const embeddedUpvotes = sanitizePostStatCount(post?.stats?.upvotes);

  return useMemo(() => {
    const shadow = postId ? readPostReactionShadow(postId) : null;
    const merged = mergePostReactionAggregateWithShadow(
      { downvotes: embeddedDownvotes, upvotes: embeddedUpvotes },
      shadow
    );
    const reconciled = reconcileReactionCountsWithStatus(merged, {
      downvoted: false,
      upvoted: shadow?.status.upvoted ?? Boolean(post?.operations?.hasUpvoted)
    });

    return {
      downvotes: resolveCappedPostActionCount(reconciled.downvotes),
      upvotes: resolveCappedPostActionCount(reconciled.upvotes),
      upvotesPending: false
    };
  }, [
    embeddedDownvotes,
    embeddedUpvotes,
    post?.operations?.hasUpvoted,
    postId,
    reactionRevision
  ]);
};
