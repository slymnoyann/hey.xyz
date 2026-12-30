import { useMemo } from "react";
import { usePostReactionStats } from "@/hooks/usePostReactionStats";
import { usePostShareStats } from "@/hooks/usePostShareStats";
import type { PostFragment } from "@/indexer/generated";

interface HeyVisiblePostStatCounts {
  comments: number;
  commentsPending: boolean;
  pending: boolean;
  quotes: number;
  quotesPending: boolean;
  reactionsPending: boolean;
  reposts: number;
  repostsPending: boolean;
  shares: number;
  sharesPending: boolean;
  tips: number;
  tipsPending: boolean;
  upvotes: number;
}

interface UseHeyVisiblePostStatCountsOptions {
  fetchComments?: boolean;
  fetchReactions?: boolean;
  fetchShares?: boolean;
  /** @deprecated Use fetchShares */
  fetchSharesIfEmpty?: boolean;
}

/** Display counts from Post.stats aggregates (+ optimistic). Pending is always false. */
export const useHeyVisiblePostStatCounts = (
  post: Pick<PostFragment, "id"> &
    Partial<Pick<PostFragment, "stats">> &
    Partial<PostFragment>,
  _options?: UseHeyVisiblePostStatCountsOptions
): HeyVisiblePostStatCounts => {
  const shareStats = usePostShareStats(post);
  const reactionStats = usePostReactionStats(post);

  return useMemo(() => {
    const reactionsPending = reactionStats.upvotesPending;
    const pending =
      shareStats.commentsPending ||
      shareStats.quotesPending ||
      shareStats.repostsPending ||
      shareStats.tipsPending ||
      reactionsPending;

    return {
      comments: shareStats.comments,
      commentsPending: shareStats.commentsPending,
      pending,
      quotes: shareStats.quotes,
      quotesPending: shareStats.quotesPending,
      reactionsPending,
      reposts: shareStats.reposts,
      repostsPending: shareStats.repostsPending,
      shares: shareStats.shares,
      sharesPending: shareStats.sharesPending,
      tips: shareStats.tips,
      tipsPending: shareStats.tipsPending,
      upvotes: reactionStats.upvotes
    };
  }, [reactionStats, shareStats]);
};
