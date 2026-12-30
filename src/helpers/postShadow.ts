import type { ReactionCounts } from "@/helpers/modifyPostReactionInCache";
import {
  getOptimisticPostReactionState,
  type OptimisticPostReactionState
} from "@/helpers/optimisticPostReactionState";
import {
  isPostActionCountCapped,
  POST_ACTION_COUNT_DISPLAY_CAP,
  resolveCappedPostActionCount
} from "@/helpers/postActionCountCap";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";

type PostReactionShadow = OptimisticPostReactionState;

export const readPostReactionShadow = (
  postId: string
): PostReactionShadow | null => getOptimisticPostReactionState(postId);

const resolveAggregateCount = (embedded: number): number => {
  const count = sanitizePostStatCount(embedded);

  if (isPostActionCountCapped(count)) {
    return POST_ACTION_COUNT_DISPLAY_CAP;
  }

  return count;
};

/** Merge indexer aggregates with an absolute shadow snapshot when present. */
export const mergePostReactionAggregateWithShadow = (
  embedded: ReactionCounts,
  shadow: PostReactionShadow | null
): ReactionCounts => {
  const baseline = {
    downvotes: resolveAggregateCount(embedded.downvotes),
    upvotes: resolveAggregateCount(embedded.upvotes)
  };

  if (!shadow) {
    return baseline;
  }

  return {
    downvotes: resolveCappedPostActionCount(shadow.counts.downvotes),
    upvotes: resolveCappedPostActionCount(shadow.counts.upvotes)
  };
};
