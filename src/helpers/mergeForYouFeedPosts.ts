import { dedupeById } from "@/helpers/dedupeById";
import { getAnyPostHighlightsWindowTimestampMs } from "@/helpers/filterHighlightsWindowPosts";
import type { AnyPostFragment } from "@/indexer/generated";

/** Newest-first merge used when combining For You batch pages. */
export const mergeForYouFeedPosts = (
  posts: readonly AnyPostFragment[]
): AnyPostFragment[] => {
  const deduped = dedupeById(posts);

  return deduped.sort(
    (first, second) =>
      getAnyPostHighlightsWindowTimestampMs(second) -
      getAnyPostHighlightsWindowTimestampMs(first)
  );
};

export const mergeForYouFeedRefreshHead = (
  incoming: readonly AnyPostFragment[],
  existing: readonly AnyPostFragment[]
): AnyPostFragment[] => {
  if (incoming.length === 0) {
    return [...existing];
  }

  if (existing.length === 0) {
    return mergeForYouFeedPosts(incoming);
  }

  return mergeForYouFeedPosts([...incoming, ...existing]);
};
