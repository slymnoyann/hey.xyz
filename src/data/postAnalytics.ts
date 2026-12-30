export const ACCOUNT_ANALYTICS_RANGES = [
  { days: 7, key: "7d" },
  { days: 14, key: "2w" },
  { days: 28, key: "4w" },
  { days: 90, key: "3m" },
  { days: 365, key: "1y" }
] as const;

export type AccountAnalyticsRangeKey =
  (typeof ACCOUNT_ANALYTICS_RANGES)[number]["key"];

export const DEFAULT_ACCOUNT_ANALYTICS_RANGE: AccountAnalyticsRangeKey = "7d";

/** Runaway guard for the indexer scan; the newest posts are kept. */
export const ANALYTICS_POST_SAFETY_CEILING = 1000;

/** Indexer pages requested per progressive tick. */
export const ANALYTICS_PAGES_PER_TICK = 2;

/** Rows revealed per "show more" press in the analytics post list. */
export const ANALYTICS_POSTS_PER_PAGE = 20;

/** Fewer days than this say nothing about which weekday is busiest. */
export const ANALYTICS_MIN_WEEKDAY_DAYS = 14;

/** Fewer posts than this say nothing about the best format or hour. */
export const ANALYTICS_MIN_COMPARE_POSTS = 5;

/** Below this many views one like is a misleadingly high rate. */
export const ANALYTICS_MIN_RATE_VIEWS = 10;
