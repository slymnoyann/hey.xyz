import {
  getHighlightsWindowCutoffMs,
  HIGHLIGHTS_AFFINITY_MULTIPLIER,
  HIGHLIGHTS_AUTHOR_REPEAT_DECAY,
  HIGHLIGHTS_GROUP_MEMBERSHIP_LOOKUP_LIMIT,
  HIGHLIGHTS_MIN_AUTHOR_GAP,
  HIGHLIGHTS_MIN_ENGAGEMENT_SCORE
} from "@/data/highlightsFeed";
import { readKnownMemberGroupAddresses } from "@/helpers/highlightsGroupMembershipCache";
import { isPublicationFromHeyApp } from "@/helpers/isPublicationFromHeyApp";
import { getPostHighlightsEngagementScore } from "@/helpers/sortExploreFeedItemsByReactions";
import type { HighlightsRankPostFragment } from "@/indexer/generated";

export type HighlightsRankPost = HighlightsRankPostFragment & {
  __typename?: "Post";
};

interface RankedHighlightEntry {
  adjusted: number;
  authorKey: string;
  groupAddress: string | null;
  id: string;
  index: number;
  raw: number;
}

export const getHighlightsRankPostTimestampMs = (
  post: Pick<HighlightsRankPost, "timestamp">
): number => {
  const value = new Date(post.timestamp).valueOf();
  return Number.isFinite(value) ? value : 0;
};

const isHighlightsRankPostWithinWindow = (
  post: Pick<HighlightsRankPost, "timestamp">,
  cutoffMs = getHighlightsWindowCutoffMs()
): boolean => getHighlightsRankPostTimestampMs(post) >= cutoffMs;

const shouldShowHighlightsRankPost = (post: HighlightsRankPost): boolean => {
  if (post.isDeleted) {
    return false;
  }

  if (!isPublicationFromHeyApp(post)) {
    return false;
  }

  if (post.author.operations?.hasBlockedMe) {
    return false;
  }

  if (post.author.operations?.isBlockedByMe) {
    return false;
  }

  if (post.author.operations?.isMutedByMe) {
    return false;
  }

  if (post.operations?.hasReported) {
    return false;
  }

  if (post.operations?.isNotInterested) {
    return false;
  }

  return true;
};

const getHighlightsRankPostScore = (
  post: Pick<HighlightsRankPost, "id" | "stats">
): number => {
  if (!post.id) {
    return 0;
  }

  return getPostHighlightsEngagementScore(post.stats);
};

const readAuthorKey = (post: HighlightsRankPost): string => {
  const address = post.author.address;

  if (typeof address !== "string" || address.length === 0) {
    return `post:${String(post.id)}`;
  }

  return address.toLowerCase();
};

const readGroupAddress = (post: HighlightsRankPost): string | null => {
  const address = post.feed?.group?.address;

  if (typeof address !== "string" || address.length === 0) {
    return null;
  }

  return address.toLowerCase();
};

const isFollowedRankAuthor = (post: HighlightsRankPost): boolean =>
  post.author.operations?.isFollowedByMe === true;

const authorRepeatMultiplier = (position: number): number =>
  position <= 0 ? 1 : HIGHLIGHTS_AUTHOR_REPEAT_DECAY ** position;

const compareRankedEntries = (
  left: { index: number; score: number },
  right: { index: number; score: number }
): number => right.score - left.score || left.index - right.index;

/**
 * Post-sort spacing pass: keeps at least `minGap` posts by other authors
 * between two posts from the same author whenever eligible candidates remain.
 * When the tail has too few distinct authors to satisfy `minGap`, picks the
 * candidate whose author appeared furthest back (breaking ties by score).
 */
const spaceRankedEntriesByAuthor = <T extends { authorKey: string }>(
  entries: readonly T[],
  minGap = HIGHLIGHTS_MIN_AUTHOR_GAP
): T[] => {
  if (minGap <= 0 || entries.length <= 1) {
    return [...entries];
  }

  const remaining = [...entries];
  const spaced: T[] = [];
  const lastIndexByAuthor = new Map<string, number>();

  while (remaining.length > 0) {
    const slot = spaced.length;
    let pickIndex = -1;

    for (let index = 0; index < remaining.length; index++) {
      const lastPos = lastIndexByAuthor.get(remaining[index].authorKey);
      if (lastPos === undefined || slot - lastPos > minGap) {
        pickIndex = index;
        break;
      }
    }

    if (pickIndex === -1) {
      let oldestPos = Number.POSITIVE_INFINITY;
      pickIndex = 0;

      for (let index = 0; index < remaining.length; index++) {
        const lastPos = lastIndexByAuthor.get(remaining[index].authorKey) ?? -1;
        if (lastPos < oldestPos) {
          oldestPos = lastPos;
          pickIndex = index;
        }
      }
    }

    const [picked] = remaining.splice(pickIndex, 1);
    lastIndexByAuthor.set(picked.authorKey, slot);
    spaced.push(picked);
  }

  return spaced;
};

/** Visibility + 72h window + min engagement, then light affinity and repeat weights. */
export const orderHighlightsRankPostIds = (
  posts: readonly HighlightsRankPost[],
  options: {
    cutoffMs?: number;
    memberGroupAddresses?: ReadonlySet<string>;
    minScore?: number;
  } = {}
): string[] => {
  const cutoffMs = options.cutoffMs ?? getHighlightsWindowCutoffMs();
  const minScore = options.minScore ?? HIGHLIGHTS_MIN_ENGAGEMENT_SCORE;
  const memberGroupAddresses =
    options.memberGroupAddresses ?? readKnownMemberGroupAddresses();
  const eligible: RankedHighlightEntry[] = [];

  for (const post of posts) {
    if (
      !shouldShowHighlightsRankPost(post) ||
      !isHighlightsRankPostWithinWindow(post, cutoffMs)
    ) {
      continue;
    }

    const raw = getHighlightsRankPostScore(post);

    if (raw < minScore) {
      continue;
    }

    const groupAddress = readGroupAddress(post);
    const hasAffinity =
      isFollowedRankAuthor(post) ||
      (groupAddress !== null && memberGroupAddresses.has(groupAddress));

    eligible.push({
      adjusted: raw * (hasAffinity ? HIGHLIGHTS_AFFINITY_MULTIPLIER : 1),
      authorKey: readAuthorKey(post),
      groupAddress,
      id: String(post.id),
      index: eligible.length,
      raw
    });
  }

  const byAuthor = new Map<string, RankedHighlightEntry[]>();

  for (const entry of eligible) {
    const group = byAuthor.get(entry.authorKey);

    if (group) {
      group.push(entry);
      continue;
    }

    byAuthor.set(entry.authorKey, [entry]);
  }

  const scored: Array<RankedHighlightEntry & { score: number }> = [];

  for (const group of byAuthor.values()) {
    group.sort((left, right) =>
      compareRankedEntries(
        { index: left.index, score: left.adjusted },
        { index: right.index, score: right.adjusted }
      )
    );

    for (const [position, entry] of group.entries()) {
      scored.push({
        ...entry,
        score: entry.adjusted * authorRepeatMultiplier(position)
      });
    }
  }

  scored.sort(compareRankedEntries);

  const seen = new Set<string>();
  const uniqueScored: Array<RankedHighlightEntry & { score: number }> = [];

  for (const entry of scored) {
    if (seen.has(entry.id)) {
      continue;
    }

    seen.add(entry.id);
    uniqueScored.push(entry);
  }

  return spaceRankedEntriesByAuthor(uniqueScored).map((entry) => entry.id);
};

/** Distinct group addresses on posts that already passed the raw score gate. */
export const collectHighlightsMembershipGroupAddresses = (
  posts: readonly HighlightsRankPost[],
  options: {
    cutoffMs?: number;
    limit?: number;
    minScore?: number;
    skipAddresses?: ReadonlySet<string>;
  } = {}
): string[] => {
  const cutoffMs = options.cutoffMs ?? getHighlightsWindowCutoffMs();
  const minScore = options.minScore ?? HIGHLIGHTS_MIN_ENGAGEMENT_SCORE;
  const limit = options.limit ?? HIGHLIGHTS_GROUP_MEMBERSHIP_LOOKUP_LIMIT;
  const skipAddresses = options.skipAddresses;
  const ranked = posts
    .filter(
      (post) =>
        shouldShowHighlightsRankPost(post) &&
        isHighlightsRankPostWithinWindow(post, cutoffMs)
    )
    .map((post) => ({
      groupAddress: readGroupAddress(post),
      raw: getHighlightsRankPostScore(post)
    }))
    .filter((entry) => entry.raw >= minScore && entry.groupAddress !== null)
    .sort((left, right) => right.raw - left.raw);

  const addresses: string[] = [];
  const seen = new Set<string>();

  for (const entry of ranked) {
    const address = entry.groupAddress;

    if (!address || seen.has(address) || skipAddresses?.has(address)) {
      continue;
    }

    seen.add(address);
    addresses.push(address);

    if (addresses.length >= limit) {
      break;
    }
  }

  return addresses;
};
