import type {
  LensWrappedPeriod,
  LensWrappedReport
} from "@/helpers/lensWrapped/buildLensWrapped";

export interface LensWrappedTile {
  /** Painted on a lime chip, like a highlight. */
  highlight?: boolean;
  label: string;
  value: string;
}

export interface LensWrappedSection {
  /** The year section is the loud one; all time sits quieter under it. */
  emphasis: "primary" | "secondary";
  tiles: LensWrappedTile[];
  title: string;
}

/**
 * Everything the card prints, already formatted. The card is always English:
 * it is shared to a feed read in every language.
 */
export interface LensWrappedCardData {
  avatarUrl: string | null;
  /** Same-origin Hey Premium seal (`/premium/*.png`), or null. */
  badgeUrl: string | null;
  handle: string | null;
  name: string;
  sections: [LensWrappedSection, LensWrappedSection];
  /** Printed in the footer, without the scheme. */
  shareLabel: string;
  year: number;
}

const WEEKDAYS = [
  "Mondays",
  "Tuesdays",
  "Wednesdays",
  "Thursdays",
  "Fridays",
  "Saturdays",
  "Sundays"
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];

const EMPTY_VALUE = "—";

export const formatWrappedCount = (value: number): string => {
  const safe = Math.max(0, Math.round(value));

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
    notation: safe >= 10_000 ? "compact" : "standard"
  }).format(safe);
};

const formatDays = (days: number): string =>
  days === 0 ? EMPTY_VALUE : `${days} ${days === 1 ? "day" : "days"}`;

const formatSince = (createdAt: string | null): string => {
  const date = createdAt ? new Date(createdAt) : null;

  if (!date || Number.isNaN(date.getTime())) {
    return EMPTY_VALUE;
  }

  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

const periodTiles = (period: LensWrappedPeriod, likesPrefix = "") => ({
  bestFriend: {
    highlight: period.bestFriend !== null,
    label: "Best friend",
    value: period.bestFriend ? `@${period.bestFriend}` : EMPTY_VALUE
  },
  busiestDay: {
    label: "Busiest day",
    value:
      period.busiestWeekday === null
        ? EMPTY_VALUE
        : (WEEKDAYS[period.busiestWeekday] ?? EMPTY_VALUE)
  },
  comments: { label: "Replies", value: formatWrappedCount(period.comments) },
  communities: {
    label: "Groups",
    value: formatWrappedCount(period.communities)
  },
  likes: {
    label: "Likes",
    value: `${likesPrefix}${formatWrappedCount(period.likes)}`
  },
  posts: { label: "Posts", value: formatWrappedCount(period.posts) },
  streak: {
    highlight: period.longestStreak > 1,
    label: "Longest streak",
    value: formatDays(period.longestStreak)
  },
  tips: { label: "Tips", value: formatWrappedCount(period.tips) },
  topApp: { label: "Top app", value: period.topApp ?? EMPTY_VALUE },
  topCommunity: {
    label: "Top group",
    value: period.topCommunity ?? EMPTY_VALUE
  },
  topSupporter: {
    highlight: period.topSupporter !== null,
    label: "Top supporter",
    value: period.topSupporter ? `@${period.topSupporter}` : EMPTY_VALUE
  },
  topWord: {
    highlight: period.topWord !== null,
    label: "Top word",
    value: period.topWord ?? EMPTY_VALUE
  }
});

export interface BuildLensWrappedCardInput {
  avatarUrl: string | null;
  badgeUrl: string | null;
  createdAt: string | null;
  followers: number | null;
  handle: string | null;
  /** True when the scan stopped before the oldest post. */
  isPartial: boolean;
  name: string;
  report: LensWrappedReport;
  shareLabel: string;
  year: number;
}

export const buildLensWrappedCardData = ({
  avatarUrl,
  badgeUrl,
  createdAt,
  followers,
  handle,
  isPartial,
  name,
  report,
  shareLabel,
  year
}: BuildLensWrappedCardInput): LensWrappedCardData => {
  const yearTiles = periodTiles(report.year);
  const allTiles = periodTiles(report.allTime, isPartial ? "~" : "");

  return {
    avatarUrl,
    badgeUrl,
    handle,
    name,
    sections: [
      {
        emphasis: "primary",
        tiles: [
          yearTiles.posts,
          yearTiles.comments,
          yearTiles.likes,
          yearTiles.topSupporter,
          yearTiles.streak,
          yearTiles.busiestDay,
          yearTiles.topWord,
          yearTiles.tips,
          yearTiles.topCommunity,
          yearTiles.communities,
          yearTiles.bestFriend,
          yearTiles.topApp
        ],
        title: String(year)
      },
      {
        emphasis: "secondary",
        tiles: [
          allTiles.posts,
          allTiles.comments,
          allTiles.likes,
          {
            label: "Followers",
            value:
              followers === null ? EMPTY_VALUE : formatWrappedCount(followers)
          },
          allTiles.streak,
          allTiles.busiestDay,
          allTiles.topSupporter,
          allTiles.tips,
          allTiles.topCommunity,
          allTiles.bestFriend,
          allTiles.topApp,
          { label: "On Lens since", value: formatSince(createdAt) }
        ],
        title: "All time"
      }
    ],
    shareLabel,
    year
  };
};

/**
 * Whose year the post is about. Someone else's card names them and tags them
 * ("Ada's ( @ada ) 2026 on Lens"), never passes as the sharer's own year.
 *
 * On Hey the tag is `@ada` with a space on each side: written that way, the
 * composer makes it a mention and the person is notified. X has its own
 * accounts, so `@ada` there would tag a stranger: the handle goes out as plain
 * `lens/ada` instead.
 */
const buildLensWrappedHeadline = (
  card: LensWrappedCardData,
  isOwn: boolean,
  platform: "hey" | "x"
): string => {
  const year = `${card.year} on Lens, wrapped 🌿`;

  if (isOwn) {
    return `My ${year}`;
  }

  if (!card.handle) {
    return `${card.name}'s ${year}`;
  }

  const tag = platform === "hey" ? `@${card.handle}` : `lens/${card.handle}`;

  return `${card.name}'s ( ${tag} ) ${year}`;
};

/** The post that goes with a shared card. */
export const buildLensWrappedPostText = (
  card: LensWrappedCardData,
  url: string,
  { isOwn, platform }: { isOwn: boolean; platform: "hey" | "x" }
): string => {
  const [yearSection] = card.sections;
  const pick = (label: string) =>
    yearSection.tiles.find((tile) => tile.label === label)?.value ??
    EMPTY_VALUE;
  const community = pick("Top group");

  return [
    buildLensWrappedHeadline(card, isOwn, platform),
    "",
    `${pick("Posts")} posts · ${pick("Replies")} replies · ${pick("Likes")} likes`,
    `Longest streak: ${pick("Longest streak")} · Busiest day: ${pick("Busiest day")}`,
    community === EMPTY_VALUE ? null : `Home group: ${community}`,
    "",
    `Get yours: ${url}`
  ]
    .filter((line) => line !== null)
    .join("\n");
};
