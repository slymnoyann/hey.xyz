import { PostReactionType } from "@/indexer/generated";

interface PostReactionFragmentStatus {
  hasUpvoted: boolean;
}

export const selectCoordinatorActiveReaction = (
  upvoteOverride: boolean | null
): PostReactionType | null | undefined => {
  if (upvoteOverride === null) {
    return undefined;
  }

  return upvoteOverride ? PostReactionType.Upvote : null;
};

export const selectCacheActiveReaction = (
  hasUpvoted: boolean
): PostReactionType | null => (hasUpvoted ? PostReactionType.Upvote : null);

export const selectBulkActiveReaction = (
  upvoted: boolean | null
): PostReactionType | null | undefined => {
  if (upvoted === null) {
    return undefined;
  }

  return upvoted ? PostReactionType.Upvote : null;
};

const selectFragmentActiveReaction = (
  fragmentStatus: PostReactionFragmentStatus
): PostReactionType | null =>
  fragmentStatus.hasUpvoted ? PostReactionType.Upvote : null;

export const selectPostReactionStatus = (
  coordinatorOverride: PostReactionType | null | undefined,
  optimisticOverride: PostReactionType | null | undefined,
  cacheStatus: PostReactionType | null | undefined,
  bulkStatus: PostReactionType | null | undefined,
  fragmentStatus: PostReactionFragmentStatus
): PostReactionType | null => {
  if (coordinatorOverride !== undefined) {
    return coordinatorOverride;
  }

  if (optimisticOverride !== undefined) {
    return optimisticOverride;
  }

  if (cacheStatus !== undefined) {
    return cacheStatus;
  }

  const fragmentActive = selectFragmentActiveReaction(fragmentStatus);
  if (fragmentActive !== null) {
    return fragmentActive;
  }

  if (bulkStatus !== undefined) {
    return bulkStatus;
  }

  return null;
};

export const hasPostReactionType = (
  activeReaction: PostReactionType | null,
  reactionType: PostReactionType
): boolean => activeReaction === reactionType;
