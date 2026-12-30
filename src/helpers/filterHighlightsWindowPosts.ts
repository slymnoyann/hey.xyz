import { getHighlightsWindowCutoffMs } from "@/data/highlightsFeed";
import { isRepost } from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";

/** Feed-item timestamp used for Discover's rolling 72h window. */
export const getAnyPostHighlightsWindowTimestampMs = (
  post: AnyPostFragment
): number => {
  const raw = isRepost(post)
    ? (post.repostOf?.timestamp ?? post.timestamp)
    : post.timestamp;
  const value = new Date(raw).valueOf();

  return Number.isFinite(value) ? value : 0;
};

const isAnyPostWithinHighlightsWindow = (
  post: AnyPostFragment,
  cutoffMs = getHighlightsWindowCutoffMs()
): boolean => getAnyPostHighlightsWindowTimestampMs(post) >= cutoffMs;

export const filterAnyPostsWithinHighlightsWindow = (
  posts: readonly AnyPostFragment[],
  cutoffMs = getHighlightsWindowCutoffMs()
): AnyPostFragment[] =>
  posts.filter((post) => isAnyPostWithinHighlightsWindow(post, cutoffMs));
