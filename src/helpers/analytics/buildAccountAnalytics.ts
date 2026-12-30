import {
  ANALYTICS_MIN_COMPARE_POSTS,
  ANALYTICS_MIN_RATE_VIEWS,
  ANALYTICS_MIN_WEEKDAY_DAYS
} from "@/data/postAnalytics";
import {
  type AccountAnalyticsWindow,
  parseUtcDayKey,
  toUtcDayKey
} from "@/helpers/analytics/accountAnalyticsRange";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import type {
  PostViewDailyPoint,
  PostViewTotals
} from "@/helpers/supabase/postViewAnalytics";

export const ENGAGEMENT_FIELDS = [
  "upvotes",
  "comments",
  "reposts",
  "quotes",
  "bookmarks",
  "tips",
  "collects"
] as const;

export type EngagementField = (typeof ENGAGEMENT_FIELDS)[number];
export type EngagementCounts = Record<EngagementField, number>;

export type AnalyticsFormat =
  | "article"
  | "audio"
  | "image"
  | "link"
  | "other"
  | "text"
  | "video";

export interface AnalyticsSourcePost {
  format: AnalyticsFormat;
  id: string;
  stats?: Partial<Record<EngagementField, number | null>> | null;
  timestampMs: number | null;
}

export interface AnalyticsDayPoint {
  dayKey: string;
  /** False for days before the daily rollup existed — rendered as "no data". */
  hasData: boolean;
  viewCount: number;
}

export interface AnalyticsPost extends AnalyticsSourcePost {
  engagements: number;
  engagementCounts: EngagementCounts;
  /** Engagements per all-time view; null when there are too few views. */
  engagementRate: number | null;
  lifetimeCount: number;
  rangeCount: number;
}

export interface AnalyticsBucket<K> {
  average: number;
  key: K;
  samples: number;
}

export interface AnalyticsReport<P extends AnalyticsSourcePost> {
  averageViewsPerPost: number | null;
  /** Views per post by publish hour, in four-hour blocks of the viewer's day. */
  byHourBlock: AnalyticsBucket<number>[];
  byFormat: AnalyticsBucket<AnalyticsFormat>[];
  /** Views per day, Monday (0) to Sunday (6). */
  byWeekday: AnalyticsBucket<number>[];
  /** Share of change against the period before; null when it cannot be known. */
  change: number | null;
  dailyAverage: number;
  dailyPoints: AnalyticsDayPoint[];
  engagementCounts: EngagementCounts;
  engagementRate: number | null;
  engagements: number;
  /** Whole window precedes the rollup start, so the chart has nothing to show. */
  isRangeBeforeDataStart: boolean;
  lifetimeTotal: number;
  peakDay: AnalyticsDayPoint | null;
  posts: (AnalyticsPost & P)[];
  publishedCount: number;
  rangeTotal: number;
}

const emptyCounts = (): EngagementCounts => ({
  bookmarks: 0,
  collects: 0,
  comments: 0,
  quotes: 0,
  reposts: 0,
  tips: 0,
  upvotes: 0
});

// More engagements than views means the views are only partly counted, so any
// rate would be made up.
const rateOf = (engagements: number, views: number): number | null =>
  views >= ANALYTICS_MIN_RATE_VIEWS && engagements <= views
    ? engagements / views
    : null;

const groupAverage = <T, K>(
  items: readonly T[],
  keyOf: (item: T) => K,
  getValue: (item: T) => number
): AnalyticsBucket<K>[] => {
  const groups = new Map<K, { samples: number; total: number }>();

  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key) ?? { samples: 0, total: 0 };
    group.samples += 1;
    group.total += getValue(item);
    groups.set(key, group);
  }

  return [...groups].map(([key, { samples, total }]) => ({
    average: total / samples,
    key,
    samples
  }));
};

interface BuildAccountAnalyticsInput<P extends AnalyticsSourcePost> {
  dataStart: string | null;
  posts: readonly P[];
  /** Daily totals from the start of the *previous* window onwards. */
  series: readonly PostViewDailyPoint[];
  totals: readonly PostViewTotals[];
  window: AccountAnalyticsWindow;
  previousSince: string;
}

export const buildAccountAnalytics = <P extends AnalyticsSourcePost>({
  dataStart,
  posts: sourcePosts,
  previousSince,
  series,
  totals,
  window: { dayKeys, since }
}: BuildAccountAnalyticsInput<P>): AnalyticsReport<P> => {
  const totalsById = new Map(totals.map((row) => [row.postId, row] as const));
  const viewsByDay = new Map(
    series.map((point) => [point.dayKey, point.viewCount] as const)
  );

  const allPosts = sourcePosts.map((post) => {
    const views = totalsById.get(post.id);
    const engagementCounts = emptyCounts();
    let engagements = 0;

    for (const field of ENGAGEMENT_FIELDS) {
      const count = sanitizePostStatCount(post.stats?.[field]);
      engagementCounts[field] = count;
      engagements += count;
    }

    const lifetimeCount = views?.lifetimeCount ?? 0;

    return {
      ...post,
      engagementCounts,
      engagementRate: rateOf(engagements, lifetimeCount),
      engagements,
      lifetimeCount,
      rangeCount: views?.rangeCount ?? 0
    };
  });

  const dayOf = (timestampMs: number | null): string | null =>
    timestampMs === null ? null : toUtcDayKey(new Date(timestampMs));
  const published = allPosts.filter((post) => {
    const day = dayOf(post.timestampMs);
    return day !== null && day >= since;
  });

  const dailyPoints = dayKeys.map((dayKey) => ({
    dayKey,
    hasData: dataStart !== null && dayKey >= dataStart,
    viewCount: viewsByDay.get(dayKey) ?? 0
  }));
  const daysWithData = dailyPoints.filter((point) => point.hasData);
  const rangeTotal = daysWithData.reduce(
    (total, point) => total + point.viewCount,
    0
  );

  let previousTotal = 0;
  for (const [dayKey, viewCount] of viewsByDay) {
    if (dayKey >= previousSince && dayKey < since) {
      previousTotal += viewCount;
    }
  }
  const canCompare = dataStart !== null && previousSince >= dataStart;

  const engagementCounts = emptyCounts();
  let engagements = 0;
  let publishedViews = 0;
  for (const post of published) {
    engagements += post.engagements;
    publishedViews += post.lifetimeCount;
    for (const field of ENGAGEMENT_FIELDS) {
      engagementCounts[field] += post.engagementCounts[field];
    }
  }

  const peakDay = daysWithData.reduce<AnalyticsDayPoint | null>(
    (best, point) => (point.viewCount > (best?.viewCount ?? 0) ? point : best),
    null
  );

  // A post from before view counting began has a partial count, so it would
  // drag its hour down for no reason.
  const fullyCounted = allPosts.filter((post) => {
    const day = dayOf(post.timestampMs);
    return dataStart !== null && day !== null && day >= dataStart;
  });

  const byFormat = groupAverage(
    published,
    (post) => post.format,
    (post) => post.lifetimeCount
  ).sort((left, right) => right.average - left.average);

  return {
    averageViewsPerPost:
      published.length > 0 ? publishedViews / published.length : null,
    byFormat:
      published.length >= ANALYTICS_MIN_COMPARE_POSTS && byFormat.length > 1
        ? byFormat
        : [],
    byHourBlock:
      fullyCounted.length >= ANALYTICS_MIN_COMPARE_POSTS
        ? groupAverage(
            fullyCounted,
            (post) =>
              Math.floor(new Date(post.timestampMs ?? 0).getHours() / 4),
            (post) => post.lifetimeCount
          ).sort((left, right) => left.key - right.key)
        : [],
    byWeekday:
      daysWithData.length >= ANALYTICS_MIN_WEEKDAY_DAYS
        ? groupAverage(
            daysWithData,
            (point) =>
              ((parseUtcDayKey(point.dayKey)?.getUTCDay() ?? 1) + 6) % 7,
            (point) => point.viewCount
          ).sort((left, right) => left.key - right.key)
        : [],
    change:
      canCompare && previousTotal > 0
        ? (rangeTotal - previousTotal) / previousTotal
        : null,
    dailyAverage:
      daysWithData.length > 0 ? rangeTotal / daysWithData.length : 0,
    dailyPoints,
    engagementCounts,
    engagementRate: rateOf(engagements, publishedViews),
    engagements,
    isRangeBeforeDataStart: daysWithData.length === 0,
    lifetimeTotal: allPosts.reduce(
      (total, post) => total + post.lifetimeCount,
      0
    ),
    peakDay,
    posts: allPosts.filter(
      (post) => post.rangeCount > 0 || (dayOf(post.timestampMs) ?? "") >= since
    ),
    publishedCount: published.length,
    rangeTotal
  };
};

export type AnalyticsPostSort = "engagements" | "rate" | "views";

export const sortAnalyticsPosts = <P extends AnalyticsPost>(
  posts: readonly P[],
  sort: AnalyticsPostSort
): P[] => {
  const getValue = (post: P): number =>
    sort === "views"
      ? post.rangeCount
      : sort === "engagements"
        ? post.engagements
        : (post.engagementRate ?? -1);

  return posts.toSorted(
    (left, right) =>
      getValue(right) - getValue(left) ||
      right.rangeCount - left.rangeCount ||
      (right.timestampMs ?? 0) - (left.timestampMs ?? 0)
  );
};
