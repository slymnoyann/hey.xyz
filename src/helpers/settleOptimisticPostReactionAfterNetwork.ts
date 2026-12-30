import type { ReactionCounts } from "@/helpers/modifyPostReactionInCache";
import {
  clearOptimisticPostReactionState,
  getOptimisticPostReactionState
} from "@/helpers/optimisticPostReactionState";
import { bumpPostReactionCountsFilterRevision } from "@/helpers/postReactionCountsFilterRevision";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";

interface NetworkReactionStatus {
  downvoted: boolean;
  upvoted: boolean;
}

/**
 * Drop the reaction shadow only once network status + aggregates catch up.
 * Keeps temporary +1/-1 visible while the indexer lags behind hasReacted.
 */
export const settleOptimisticPostReactionAfterNetwork = (
  postId: string,
  networkCounts: ReactionCounts,
  networkStatus: NetworkReactionStatus
): void => {
  const shadow = getOptimisticPostReactionState(postId);

  if (!shadow) {
    bumpPostReactionCountsFilterRevision(postId);
    return;
  }

  const networkUpvotes = sanitizePostStatCount(networkCounts.upvotes);
  const networkDownvotes = sanitizePostStatCount(networkCounts.downvotes);

  const statusMatches =
    shadow.status.upvoted === networkStatus.upvoted &&
    shadow.status.downvoted === networkStatus.downvoted;

  const upvoteCaughtUp = shadow.status.upvoted
    ? networkUpvotes >= shadow.counts.upvotes
    : networkUpvotes <= shadow.counts.upvotes;
  const downvoteCaughtUp = shadow.status.downvoted
    ? networkDownvotes >= shadow.counts.downvotes
    : networkDownvotes <= shadow.counts.downvotes;

  if (statusMatches && upvoteCaughtUp && downvoteCaughtUp) {
    clearOptimisticPostReactionState(postId);
    return;
  }

  bumpPostReactionCountsFilterRevision(postId);
};
