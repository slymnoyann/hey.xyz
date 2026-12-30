import { SITE_URL } from "@/data/constants";
import type { AccountAnalyticsRangeKey } from "@/data/postAnalytics";
import type { StockPnlCardData } from "@/helpers/tokenizedStockTrade/pnlShareCard";

interface AnalyticsRangeShareCopy {
  cardEyebrow: string;
  fileSlug: string;
  postLead: string;
  shortTag: string;
}

const RANGE_SHARE_COPY: Record<
  AccountAnalyticsRangeKey,
  AnalyticsRangeShareCopy
> = {
  "1y": {
    cardEyebrow: "Last 12 months · Views",
    fileSlug: "1y",
    postLead: "My year on Hey",
    shortTag: "1Y"
  },
  "2w": {
    cardEyebrow: "Last 2 weeks · Views",
    fileSlug: "2w",
    postLead: "My last 2 weeks on Hey",
    shortTag: "2W"
  },
  "3m": {
    cardEyebrow: "Last 3 months · Views",
    fileSlug: "3m",
    postLead: "My last 3 months on Hey",
    shortTag: "3M"
  },
  "4w": {
    cardEyebrow: "Last 4 weeks · Views",
    fileSlug: "4w",
    postLead: "My last 4 weeks on Hey",
    shortTag: "4W"
  },
  "7d": {
    cardEyebrow: "Last 7 days · Views",
    fileSlug: "7d",
    postLead: "My last 7 days on Hey",
    shortTag: "7D"
  }
};

export interface AnalyticsShareMetrics {
  avatarUrl?: string | null;
  badgeUrl: string | null;
  change: number | null;
  dailyAverage: number;
  date?: Date;
  engagementRate: number | null;
  engagements: number;
  lifetimeTotal: number;
  publishedCount: number;
  rangeKey: AccountAnalyticsRangeKey;
  rangeTotal: number;
  username: string | null;
}

const formatEnCount = (value: number): string => {
  const safe = Math.max(0, Math.round(value));

  if (safe >= 10_000) {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 1,
      notation: "compact"
    }).format(safe);
  }

  return new Intl.NumberFormat("en-US").format(safe);
};

const formatEnAverage = (value: number): string => {
  const safe = Math.max(0, value);

  if (safe >= 10_000) {
    return formatEnCount(safe);
  }

  if (safe >= 10) {
    return new Intl.NumberFormat("en-US").format(Math.round(safe));
  }

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1
  }).format(Math.round(safe * 10) / 10);
};

const formatEnSignedPercent = (value: number): string =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
    signDisplay: "exceptZero",
    style: "percent"
  }).format(value);

const formatEnRate = (value: number): string =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
    style: "percent"
  }).format(value);

const pluralize = (count: number, singular: string, plural: string): string =>
  count === 1 ? singular : plural;

const resolveShareUrl = (username: string | null): string =>
  username ? `${SITE_URL}/u/${username}` : `${SITE_URL}/analytics`;

export const getAnalyticsShareFilename = (
  rangeKey: AccountAnalyticsRangeKey
): string => `hey-analytics-${RANGE_SHARE_COPY[rangeKey].fileSlug}.png`;

/**
 * Builds the English share post copy for a given analytics range (`7d`, `2w`,
 * `4w`, `3m`, `1y`). Always English + US numbers so feed readers in every
 * locale read it consistently (same rule as Stock PnL & Bridge shares).
 */
export const buildAnalyticsSharePostText = ({
  change,
  engagementRate,
  engagements,
  publishedCount,
  rangeKey,
  rangeTotal,
  username
}: AnalyticsShareMetrics): string => {
  const meta = RANGE_SHARE_COPY[rangeKey];
  const viewsPart =
    change !== null
      ? `${formatEnCount(rangeTotal)} ${pluralize(rangeTotal, "view", "views")} (${formatEnSignedPercent(change)} vs previous period)`
      : `${formatEnCount(rangeTotal)} ${pluralize(rangeTotal, "view", "views")}`;

  const details: string[] = [viewsPart];

  if (engagements > 0) {
    details.push(
      `${formatEnCount(engagements)} ${pluralize(engagements, "engagement", "engagements")}`
    );
  }

  if (publishedCount > 0) {
    details.push(
      `${formatEnCount(publishedCount)} ${pluralize(publishedCount, "post", "posts")}`
    );
  }

  const rateSuffix =
    engagementRate !== null
      ? ` · ${formatEnRate(engagementRate)} engagement rate`
      : "";

  return `${meta.postLead}: ${details.join(", ")}${rateSuffix}.\n\n${resolveShareUrl(username)}`;
};

/**
 * Builds the 1200×720 share card payload for the selected analytics window.
 * Reuses the Stock PnL canvas renderer (`renderStockPnlShareCard`) so both
 * cards share identical typography, contours, premium seal, and QR layout.
 */
export const buildAnalyticsShareCardData = ({
  avatarUrl = null,
  badgeUrl,
  change,
  dailyAverage,
  date = new Date(),
  engagementRate,
  engagements,
  lifetimeTotal,
  publishedCount,
  rangeKey,
  rangeTotal,
  username
}: AnalyticsShareMetrics): StockPnlCardData => {
  const meta = RANGE_SHARE_COPY[rangeKey];
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);

  const headlineTone =
    change !== null && change > 0
      ? "positive"
      : change !== null && change < 0
        ? "negative"
        : "neutral";

  const sublineParts: string[] = [];
  if (change !== null) {
    sublineParts.push(`${formatEnSignedPercent(change)} vs previous period`);
  }
  sublineParts.push(`${formatEnAverage(dailyAverage)} / day`);
  if (change === null && lifetimeTotal > rangeTotal) {
    sublineParts.push(`${formatEnCount(lifetimeTotal)} all-time`);
  }

  const thirdTile =
    engagementRate !== null
      ? {
          label: "Eng. rate",
          tone:
            engagementRate > 0 ? ("positive" as const) : ("neutral" as const),
          value: formatEnRate(engagementRate)
        }
      : {
          label: "Daily avg",
          value: formatEnAverage(dailyAverage)
        };

  return {
    avatarUrl,
    badgeUrl,
    dateLabel: `${meta.shortTag} · ${formattedDate}`,
    eyebrow: meta.cardEyebrow,
    handle: username ? `@${username}` : null,
    headline: formatEnCount(rangeTotal),
    headlineTone,
    subline: sublineParts.join(" · "),
    tiles: [
      {
        label: "Posts",
        value: formatEnCount(publishedCount)
      },
      {
        label: "Engagements",
        value: formatEnCount(engagements)
      },
      thirdTile
    ],
    title: "Account Analytics",
    url: resolveShareUrl(username)
  };
};
