/**
 * Rank-only scan uses PageSize.Fifty — 10 pages is the ~500 root-post and quote
 * ceiling. The displayed order is that whole set, not the first page alone.
 */
export const HIGHLIGHTS_RANK_PAGE_BATCH_COUNT = 10;
export const HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT = 10;
export const HIGHLIGHTS_MIN_ENGAGEMENT_SCORE = 5;
/** One boost when the viewer follows the author or belongs to the post's group. */
export const HIGHLIGHTS_AFFINITY_MULTIPLIER = 1.2;
/** Exponential decay per repeated post from the same author (`0.72^position`). */
export const HIGHLIGHTS_AUTHOR_REPEAT_DECAY = 0.72;
/** Minimum number of posts from other authors between two posts by the same author. */
export const HIGHLIGHTS_MIN_AUTHOR_GAP = 3;
/** Membership lookups stay off the first-paint path and cap at one small batch. */
export const HIGHLIGHTS_GROUP_MEMBERSHIP_LOOKUP_LIMIT = 20;
export const HIGHLIGHTS_WINDOW_MS = 72 * 60 * 60 * 1000;
/** Weighted engagement for highlights ranking. */
export const HIGHLIGHTS_SCORE_WEIGHTS = {
  bookmarks: 1.25,
  comments: 2,
  downvotes: 2,
  quotes: 2.5,
  reposts: 1.5,
  tips: 3,
  upvotes: 1
} as const;

export const getHighlightsWindowCutoffMs = (nowMs = Date.now()): number =>
  nowMs - HIGHLIGHTS_WINDOW_MS;
