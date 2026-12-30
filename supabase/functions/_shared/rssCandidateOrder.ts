export interface RssOrderableCandidate {
  item: {
    feedUrl: string;
    publishedAt: Date;
  };
  windowTier: string;
}

const SOURCE_COOLDOWN_MS = 4 * 60 * 60 * 1000;

/**
 * Global clickbait, advertorial, and low-signal headline filter applied across
 * all @heynews RSS groups.
 */
const GLOBAL_RSS_NOISE_PATTERNS: readonly RegExp[] = [
  /\bprice predictions?\b/i,
  /\bsponsored\b/i,
  /\bpress release\b/i,
  /\badvertorial\b/i,
  /\bpaid post\b/i,
  /\bpartner content\b/i,
  /\bhere(?:'|’)?s why\b/i,
  /\bif you (?:had )?invested\b/i,
  /\bhow much you(?:'|’)?d have\b/i,
  /\byou won(?:'|’)?t believe\b/i,
  /\btop \d{1,2} best\b/i,
  /\bbest \d{1,2} (?:stocks?|coins?|tokens?|cryptos?)\b/i,
  /\bstocks? to (?:watch|buy)\b/i
];

export const isLowQualityRssHeadline = (title: string): boolean =>
  GLOBAL_RSS_NOISE_PATTERNS.some((pattern) => pattern.test(title));

const lastPostedRank = (
  feedUrl: string,
  lastPostedAtByFeedUrl: ReadonlyMap<string, number>
): number => lastPostedAtByFeedUrl.get(feedUrl) ?? Number.NEGATIVE_INFINITY;

const compareWithinTier = <T extends RssOrderableCandidate>(
  left: T,
  right: T,
  lastPostedAtByFeedUrl: ReadonlyMap<string, number>,
  feedPriorityByUrl?: ReadonlyMap<string, number>,
  nowMs?: number
): number => {
  const leftRank = lastPostedRank(left.item.feedUrl, lastPostedAtByFeedUrl);
  const rightRank = lastPostedRank(right.item.feedUrl, lastPostedAtByFeedUrl);

  if (nowMs !== undefined) {
    const leftOnCooldown = nowMs - leftRank < SOURCE_COOLDOWN_MS;
    const rightOnCooldown = nowMs - rightRank < SOURCE_COOLDOWN_MS;

    if (leftOnCooldown !== rightOnCooldown) {
      return leftOnCooldown ? 1 : -1;
    }
  }

  if (leftRank !== rightRank) {
    return leftRank - rightRank;
  }

  if (feedPriorityByUrl) {
    const leftPriority =
      feedPriorityByUrl.get(left.item.feedUrl) ?? Number.MAX_SAFE_INTEGER;
    const rightPriority =
      feedPriorityByUrl.get(right.item.feedUrl) ?? Number.MAX_SAFE_INTEGER;

    if (leftPriority !== rightPriority) {
      return leftPriority - rightPriority;
    }
  }

  return right.item.publishedAt.getTime() - left.item.publishedAt.getTime();
};

/** Reorders each contiguous window tier. Earlier tiers stay ahead of later ones. */
export const orderRssCandidatesWithinTiers = <T extends RssOrderableCandidate>(
  candidates: readonly T[],
  lastPostedAtByFeedUrl: ReadonlyMap<string, number>,
  feedPriorityByUrl?: ReadonlyMap<string, number>,
  nowMs?: number
): T[] => {
  const ordered: T[] = [];
  let index = 0;

  while (index < candidates.length) {
    const tier = candidates[index]?.windowTier;
    const block: T[] = [];

    while (
      index < candidates.length &&
      candidates[index]?.windowTier === tier
    ) {
      const candidate = candidates[index];

      if (candidate) {
        block.push(candidate);
      }

      index += 1;
    }

    block.sort((left, right) =>
      compareWithinTier(
        left,
        right,
        lastPostedAtByFeedUrl,
        feedPriorityByUrl,
        nowMs
      )
    );
    ordered.push(...block);
  }

  return ordered;
};
