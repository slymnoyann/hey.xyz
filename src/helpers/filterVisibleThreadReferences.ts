import { filterHeyVisibleAnyPosts } from "@/helpers/filterHeyVisibleAnyPosts";
import { isMutedWordFeedPost } from "@/helpers/mutedWords/isMutedWordFeedPost";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

interface ThreadVisibilityContext {
  allowCrossAppInteractions: boolean;
}

export const buildThreadVisibilityContext = (
  _threadRootPost: PostFragment | null | undefined
): ThreadVisibilityContext => ({
  allowCrossAppInteractions: false
});

export const passesModerationFiltersForAnyPost = (
  item: AnyPostFragment
): boolean => {
  if (item.__typename === "Repost") {
    if (item.author.operations?.hasBlockedMe) {
      return false;
    }
    if (item.author.operations?.isBlockedByMe) {
      return false;
    }
    if (item.repostOf?.operations?.isNotInterested) {
      return false;
    }
    return true;
  }

  if (item.__typename === "Post") {
    if (item.author.operations?.hasBlockedMe) {
      return false;
    }
    if (item.author.operations?.isBlockedByMe) {
      return false;
    }
    if (item.operations?.hasReported) {
      return false;
    }
    if (item.operations?.isNotInterested) {
      return false;
    }
    return !item.isDeleted;
  }

  return false;
};

export const filterVisibleThreadReferences = (
  rows: AnyPostFragment[],
  _context?: ThreadVisibilityContext
): AnyPostFragment[] => filterHeyVisibleAnyPosts(rows);

export const filterVisibleThreadComments = (
  rows: AnyPostFragment[],
  _context?: ThreadVisibilityContext
): AnyPostFragment[] =>
  filterHeyVisibleAnyPosts(rows).filter(
    (item) => item.__typename === "Post" && !isMutedWordFeedPost(item)
  );
