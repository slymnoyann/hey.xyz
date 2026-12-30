import { HIGHLIGHTS_SCORE_WEIGHTS } from "@/data/highlightsFeed";
import type { ExplorePostFeedVirtualItem } from "@/helpers/collapseAdjacentExploreReposts";
import { isRepost } from "@/helpers/postHelpers";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { isSidebarIntroFeedItem } from "@/helpers/sidebarIntroFeedCards";
import { isSuggestedGroupsFeedItem } from "@/helpers/suggestedGroupsFeed";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

type PostHighlightsStats = {
  bookmarks?: number | null;
  comments?: number | null;
  downvotes?: number | null;
  quotes?: number | null;
  reposts?: number | null;
  tips?: number | null;
  upvotes?: number | null;
};

/**
 * Weighted highlights score:
 * upvotes*1 + bookmarks*1.25 + reposts*1.5 + comments*2 + quotes*2.5 +
 * tips*3 − downvotes*2
 */
export const getPostHighlightsEngagementScore = (
  stats: PostHighlightsStats | null | undefined
): number => {
  const bookmarks = sanitizePostStatCount(stats?.bookmarks);
  const comments = sanitizePostStatCount(stats?.comments);
  const reposts = sanitizePostStatCount(stats?.reposts);
  const quotes = sanitizePostStatCount(stats?.quotes);
  const tips = sanitizePostStatCount(stats?.tips);
  const upvotes = sanitizePostStatCount(stats?.upvotes);
  const downvotes = sanitizePostStatCount(stats?.downvotes);

  return (
    upvotes * HIGHLIGHTS_SCORE_WEIGHTS.upvotes +
    bookmarks * HIGHLIGHTS_SCORE_WEIGHTS.bookmarks +
    comments * HIGHLIGHTS_SCORE_WEIGHTS.comments +
    quotes * HIGHLIGHTS_SCORE_WEIGHTS.quotes +
    reposts * HIGHLIGHTS_SCORE_WEIGHTS.reposts +
    tips * HIGHLIGHTS_SCORE_WEIGHTS.tips -
    downvotes * HIGHLIGHTS_SCORE_WEIGHTS.downvotes
  );
};

/** Aggregates on the post fragment are enough for ranking. */
export const postHighlightsRankingStatsReady = (
  post: Pick<PostFragment, "id" | "stats"> | null | undefined
): boolean => Boolean(post?.id);

/** Highlights ranking score from Post.stats aggregates (+ raw bookmarks). */
export const getPostHighlightsRankingEngagementScore = (
  post: Pick<PostFragment, "id" | "stats"> | null | undefined
): number => {
  if (!post?.id) {
    return 0;
  }

  return getPostHighlightsEngagementScore(post.stats);
};

const resolveExploreFeedItemHighlightsRankingPost = (
  item: ExplorePostFeedVirtualItem
): Pick<PostFragment, "id" | "stats"> | null => {
  if (item.variant === "collapsedReposts") {
    return item.timelineItem.primary;
  }

  if (item.variant === "collapsedDuplicateContent") {
    return item.primary.__typename === "Post" ? item.primary : null;
  }

  if (
    item.variant === "whoToFollow" ||
    isSidebarIntroFeedItem(item) ||
    isSuggestedGroupsFeedItem(item)
  ) {
    return null;
  }

  if (isRepost(item.post)) {
    return item.post.repostOf ?? null;
  }

  if (item.post.__typename === "Post") {
    return item.post;
  }

  return null;
};

const getAnyPostHighlightsEngagementScore = (post: AnyPostFragment): number => {
  if (isRepost(post)) {
    return getPostHighlightsEngagementScore(post.repostOf?.stats);
  }

  if (post.__typename === "Post") {
    return getPostHighlightsEngagementScore(post.stats);
  }

  return 0;
};

const getExploreFeedItemHighlightsEngagementScore = (
  item: ExplorePostFeedVirtualItem
): number => {
  if (item.variant === "collapsedReposts") {
    return getPostHighlightsEngagementScore(item.timelineItem.primary.stats);
  }

  if (item.variant === "collapsedDuplicateContent") {
    return getAnyPostHighlightsEngagementScore(item.primary);
  }

  if (
    item.variant === "whoToFollow" ||
    isSidebarIntroFeedItem(item) ||
    isSuggestedGroupsFeedItem(item)
  ) {
    return 0;
  }

  return getAnyPostHighlightsEngagementScore(item.post);
};

const isExploreFeedItemHighlightsRankingReady = (
  item: ExplorePostFeedVirtualItem
): boolean =>
  postHighlightsRankingStatsReady(
    resolveExploreFeedItemHighlightsRankingPost(item)
  );

export const sortExploreFeedItemsByReactions = (
  items: ExplorePostFeedVirtualItem[]
): ExplorePostFeedVirtualItem[] =>
  items.toSorted(
    (left, right) =>
      getExploreFeedItemHighlightsEngagementScore(right) -
      getExploreFeedItemHighlightsEngagementScore(left)
  );

const filterExploreFeedItemsByMinEngagementScore = (
  items: ExplorePostFeedVirtualItem[],
  minScore: number
): ExplorePostFeedVirtualItem[] =>
  items.filter(
    (item) => getExploreFeedItemHighlightsEngagementScore(item) >= minScore
  );

const filterExploreFeedItemsReadyForHighlightsRanking = (
  items: ExplorePostFeedVirtualItem[]
): ExplorePostFeedVirtualItem[] =>
  items.filter((item) => isExploreFeedItemHighlightsRankingReady(item));

interface PrepareHighlightsExploreFeedItemsOptions {
  /**
   * Keep the incoming rank snapshot. Live `Post.stats` (tips, likes) must not
   * reshuffle a painted Discover list — that jumps the row to index 0 and
   * breaks pop/keep-alive restore.
   */
  preserveRankOrder?: boolean;
}

export const prepareHighlightsExploreFeedItems = (
  items: ExplorePostFeedVirtualItem[],
  minScore: number,
  options?: PrepareHighlightsExploreFeedItemsOptions
): ExplorePostFeedVirtualItem[] => {
  const ready = filterExploreFeedItemsReadyForHighlightsRanking(items);
  const ordered = options?.preserveRankOrder
    ? ready
    : sortExploreFeedItemsByReactions(ready);

  return filterExploreFeedItemsByMinEngagementScore(ordered, minScore);
};
