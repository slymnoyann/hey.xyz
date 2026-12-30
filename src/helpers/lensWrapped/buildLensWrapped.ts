import {
  LENS_WRAPPED_MIN_PATTERN_ITEMS,
  LENS_WRAPPED_MIN_WORD_ITEMS
} from "@/data/lensWrapped";

export type LensWrappedItemKind = "comment" | "post" | "quote" | "repost";

/** One thing the account published on Lens, from any app. */
export interface LensWrappedItem {
  /** Lens app it was published from, e.g. "Hey" or "Orb". */
  app: string | null;
  /** Lens Group (community) the item was published in. */
  community: { address: string; name: string } | null;
  content: string | null;
  kind: LensWrappedItemKind;
  /** Usernames of the accounts that liked the item, when they were read. */
  likedBy: readonly string[];
  /** Username of the account a comment answers; null for self-replies. */
  replyTo: string | null;
  /** Tips the item has received. */
  tips: number;
  timestampMs: number | null;
  /** Likes the item has received (Post.stats aggregate). */
  upvotes: number;
}

export interface LensWrappedPeriod {
  activeDays: number;
  /** Username replied to most, or null when nobody stands out. */
  bestFriend: string | null;
  /** 0 = Monday … 6 = Sunday. Null when there is too little to tell. */
  busiestWeekday: number | null;
  comments: number;
  /** Distinct Lens Groups posted in. */
  communities: number;
  likes: number;
  longestStreak: number;
  /** Root posts and quotes. */
  posts: number;
  reposts: number;
  tips: number;
  topApp: string | null;
  topCommunity: string | null;
  /** Username that liked the account's items most, or null. */
  topSupporter: string | null;
  topWord: string | null;
}

export interface LensWrappedReport {
  allTime: LensWrappedPeriod;
  year: LensWrappedPeriod;
}

/** Lens's own totals for the account (`accountStats.feedStats`). */
export interface LensWrappedFeedTotals {
  comments: number;
  /** Every publication: posts, comments, quotes and reposts together. */
  posts: number;
  reposts: number;
}

const MS_PER_DAY = 86_400_000;

// Common English and Turkish words that say nothing about the author.
const STOPWORDS = new Set(
  "about after again all also and any are because been before being but can could did does doing done dont down each even ever every for from get gets getting got had has have having her here hers him his how into its just know like made make many more most much must not now off once one only other our out over own really same see she should some such than that thats the their them then there these they thing things think this those through too under until very want was way well were what when where which while who why will with would yes yet you your youre ama ancak artık aslında bana bazı ben beni benim biz bize bizim bir biraz birçok böyle bu buna bunu bunun burada çok çünkü da daha dahi de değil diye en gibi hem hep hepsi her hiç için ile ise kadar ki kim mı mi mu mü nasıl ne neden nerede niye o olan olarak oldu olsun onlar onu onun öyle sadece sana sen seni senin siz şey şimdi şu tüm var ve veya ya yani yok zaten gm gn lol omg https http www com xyz".split(
    " "
  )
);

const URL_PATTERN = /\bhttps?:\/\/\S+|\bwww\.\S+/giu;
const MENTION_PATTERN = /(^|\s)@[\w./-]+/gu;
const WORD_PATTERN = /\p{L}[\p{L}\p{N}'’]*/gu;

/** Distinct words of one item that could be its author's top word. */
export const extractWrappedWords = (content: string | null): Set<string> => {
  const words = new Set<string>();

  if (!content) {
    return words;
  }

  const text = content
    .replace(URL_PATTERN, " ")
    .replace(MENTION_PATTERN, " ")
    .toLowerCase();

  for (const match of text.matchAll(WORD_PATTERN)) {
    const word = match[0].replace(/['’]s?$/u, "");

    if (word.length >= 3 && word.length <= 24 && !STOPWORDS.has(word)) {
      words.add(word);
    }
  }

  return words;
};

/** Days since the epoch for the item's calendar day in the viewer's zone. */
const localDayNumber = (date: Date): number =>
  Math.round(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY
  );

const longestRun = (days: readonly number[]): number => {
  let best = 0;
  let current = 0;
  let previous: number | null = null;

  for (const day of days) {
    current = previous !== null && day === previous + 1 ? current + 1 : 1;
    best = Math.max(best, current);
    previous = day;
  }

  return best;
};

const topKey = <K>(counts: Map<K, number>, minimum: number): K | null => {
  let bestKey: K | null = null;
  let bestCount = 0;

  for (const [key, count] of counts) {
    if (count > bestCount) {
      bestKey = key;
      bestCount = count;
    }
  }

  return bestCount >= minimum ? bestKey : null;
};

const increment = <K>(counts: Map<K, number>, key: K) => {
  counts.set(key, (counts.get(key) ?? 0) + 1);
};

const safeCount = (value: number): number =>
  Number.isFinite(value) ? Math.max(0, value) : 0;

/**
 * Sums one period. Reposts count toward reposts made only: the calendar
 * patterns, likes, supporters, tips, words and communities describe what the
 * account wrote.
 */
export const buildWrappedPeriod = (
  items: readonly LensWrappedItem[]
): LensWrappedPeriod => {
  let posts = 0;
  let comments = 0;
  let reposts = 0;
  let likes = 0;
  let tips = 0;
  let authored = 0;
  const days = new Set<number>();
  const weekdays = new Map<number, number>();
  const words = new Map<string, number>();
  const apps = new Map<string, number>();
  const communities = new Map<string, number>();
  const communityNames = new Map<string, string>();
  const friends = new Map<string, number>();
  const supporters = new Map<string, number>();

  for (const item of items) {
    if (item.kind === "repost") {
      reposts += 1;
      continue;
    }

    if (item.kind === "comment") {
      comments += 1;
    } else {
      posts += 1;
    }

    authored += 1;
    likes += safeCount(item.upvotes);
    tips += safeCount(item.tips);

    if (item.app) {
      increment(apps, item.app);
    }

    if (item.community) {
      increment(communities, item.community.address);
      communityNames.set(item.community.address, item.community.name);
    }

    for (const supporter of item.likedBy) {
      increment(supporters, supporter);
    }

    if (item.kind === "comment" && item.replyTo) {
      increment(friends, item.replyTo);
    }

    for (const word of extractWrappedWords(item.content)) {
      increment(words, word);
    }

    if (item.timestampMs === null) {
      continue;
    }

    const date = new Date(item.timestampMs);
    days.add(localDayNumber(date));
    increment(weekdays, (date.getDay() + 6) % 7);
  }

  const topCommunity = topKey(communities, 1);
  return {
    activeDays: days.size,
    bestFriend: topKey(friends, 2),
    busiestWeekday:
      authored >= LENS_WRAPPED_MIN_PATTERN_ITEMS ? topKey(weekdays, 1) : null,
    comments,
    communities: communities.size,
    likes,
    longestStreak: longestRun([...days].sort((left, right) => left - right)),
    posts,
    reposts,
    tips,
    topApp: topKey(apps, 1),
    topCommunity: topCommunity
      ? (communityNames.get(topCommunity) ?? null)
      : null,
    topSupporter: topKey(supporters, 2),
    topWord: topKey(words, LENS_WRAPPED_MIN_WORD_ITEMS)
  };
};

/** The year and all-time summaries of a finished scan. */
export const summarizeLensWrappedScan = (
  items: readonly LensWrappedItem[],
  year: number
): LensWrappedReport => ({
  allTime: buildWrappedPeriod(items),
  year: buildWrappedPeriod(
    items.filter(
      (item) =>
        item.timestampMs !== null &&
        new Date(item.timestampMs).getFullYear() === year
    )
  )
});

/**
 * Lens's own totals cover items past the scan ceiling. They only ever raise a
 * count: they leave out posts in community feeds, which the scan includes.
 */
export const applyLensFeedTotals = (
  report: LensWrappedReport,
  feedTotals: LensWrappedFeedTotals | null | undefined
): LensWrappedReport => {
  if (!feedTotals) {
    return report;
  }

  const scanned = report.allTime;

  return {
    allTime: {
      ...scanned,
      comments: Math.max(scanned.comments, feedTotals.comments),
      posts: Math.max(
        scanned.posts,
        feedTotals.posts - feedTotals.comments - feedTotals.reposts
      ),
      reposts: Math.max(scanned.reposts, feedTotals.reposts)
    },
    year: report.year
  };
};
