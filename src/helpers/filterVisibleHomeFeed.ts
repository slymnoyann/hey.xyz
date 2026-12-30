import { shouldShowHeyVisibleAnyPost } from "@/helpers/filterHeyVisibleAnyPosts";
import { passesModerationFiltersForAnyPost } from "@/helpers/filterVisibleThreadReferences";
import { isMutedWordFeedPost } from "@/helpers/mutedWords/isMutedWordFeedPost";
import { shouldHideV2EraV1OriginalFromFeeds } from "@/helpers/shouldHideV2EraV1OriginalFromFeeds";
import type {
  AnyPostFragment,
  PostFragment,
  TimelineItemFragment
} from "@/indexer/generated";

const isHomeFeedAuthorMuted = (post: AnyPostFragment): boolean => {
  if (post.author.operations?.isMutedByMe) {
    return true;
  }

  if (post.__typename === "Repost") {
    return Boolean(post.repostOf?.author.operations?.isMutedByMe);
  }

  return false;
};

export const shouldShowInHeyHomeFeed = (
  post: AnyPostFragment | null | undefined
): boolean => {
  if (!post) {
    return false;
  }

  return (
    shouldShowHeyVisibleAnyPost(post) &&
    !isHomeFeedAuthorMuted(post) &&
    !isMutedWordFeedPost(post) &&
    !shouldHideV2EraV1OriginalFromFeeds(post)
  );
};

export const filterVisibleHomeFeedAnyPosts = (
  posts: AnyPostFragment[]
): AnyPostFragment[] => posts.filter(shouldShowInHeyHomeFeed);

/** Muted or blocked people anywhere in the conversation, or a muted word. */
const shouldShowTimelineComment = (comment: PostFragment): boolean => {
  if (
    !passesModerationFiltersForAnyPost(comment) ||
    isHomeFeedAuthorMuted(comment) ||
    isMutedWordFeedPost(comment)
  ) {
    return false;
  }

  let ancestor = comment.commentOn as PostFragment | null | undefined;

  while (ancestor) {
    const operations = ancestor.author?.operations;

    if (operations?.isMutedByMe || operations?.isBlockedByMe) {
      return false;
    }

    ancestor = ancestor.commentOn as PostFragment | null | undefined;
  }

  return true;
};

export const filterVisibleHomeFeedTimelineItems = (
  items: TimelineItemFragment[]
): TimelineItemFragment[] =>
  items.flatMap((item) => {
    if (
      !shouldShowInHeyHomeFeed(item.primary as AnyPostFragment) ||
      (item.primary.commentOn && !shouldShowTimelineComment(item.primary))
    ) {
      return [];
    }

    const allComments = item.comments ?? [];
    const reposts = item.reposts.filter((repost) =>
      shouldShowInHeyHomeFeed(repost as AnyPostFragment)
    );
    const comments = allComments.filter(shouldShowTimelineComment);

    if (
      reposts.length === item.reposts.length &&
      comments.length === allComments.length
    ) {
      return [item];
    }

    // Only a hidden comment brought this post here.
    if (
      allComments.length > 0 &&
      comments.length === 0 &&
      reposts.length === 0 &&
      !item.primary.author.operations?.isFollowedByMe
    ) {
      return [];
    }

    return [{ ...item, comments, reposts }];
  });
