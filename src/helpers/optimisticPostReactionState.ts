import type { ReactionCounts } from "@/helpers/modifyPostReactionInCache";
import { bumpPostReactionCountsFilterRevision } from "@/helpers/postReactionCountsFilterRevision";

export interface OptimisticPostReactionStatus {
  downvoted: boolean;
  upvoted: boolean;
}

/** Absolute reaction shadow overlay (Bluesky post-shadow analogue). */
export interface OptimisticPostReactionState {
  counts: ReactionCounts;
  status: OptimisticPostReactionStatus;
}

const optimisticStateByPostId = new Map<string, OptimisticPostReactionState>();

export const setOptimisticPostReactionState = (
  postId: string,
  state: OptimisticPostReactionState
): void => {
  optimisticStateByPostId.set(postId, state);
  bumpPostReactionCountsFilterRevision(postId);
};

export const getOptimisticPostReactionState = (
  postId: string
): OptimisticPostReactionState | null =>
  optimisticStateByPostId.get(postId) ?? null;

export const hasOptimisticPostReactionState = (postId: string): boolean =>
  optimisticStateByPostId.has(postId);

export const clearOptimisticPostReactionState = (postId: string): void => {
  optimisticStateByPostId.delete(postId);
  bumpPostReactionCountsFilterRevision(postId);
};

export const getOptimisticPostReactionCounts = (
  postId: string
): ReactionCounts | null =>
  getOptimisticPostReactionState(postId)?.counts ?? null;
