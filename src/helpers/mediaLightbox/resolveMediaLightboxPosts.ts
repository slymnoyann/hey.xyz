import {
  getTargetPostForLightbox,
  postHasLightboxMedia,
  postHasLightboxVideo
} from "@/helpers/mediaLightbox/getPostLightboxMediaItems";
import type { AnyPostFragment } from "@/indexer/generated";

/** Ordered unique posts that can appear in the vertical media lightbox. */
export const collectMediaLightboxPosts = (
  posts: AnyPostFragment[]
): AnyPostFragment[] => {
  const seen = new Set<string>();
  const result: AnyPostFragment[] = [];

  for (const post of posts) {
    const target = getTargetPostForLightbox(post);

    if (!target || !postHasLightboxMedia(post)) {
      continue;
    }

    if (seen.has(target.id)) {
      continue;
    }

    seen.add(target.id);
    result.push(post);
  }

  return result;
};

/** Unique posts that include at least one video attachment for Reels. */
export const collectVideoLightboxPosts = (
  posts: AnyPostFragment[]
): AnyPostFragment[] =>
  collectMediaLightboxPosts(posts).filter(postHasLightboxVideo);

/**
 * Always open on the clicked post. Neighbors follow ambient feed order so
 * vertical paging still works; never leave the seed mid-list where a failed
 * scroll-to-index would show the wrong first frame.
 */
export const resolveMediaLightboxPosts = (
  current: AnyPostFragment,
  environment: AnyPostFragment[]
): AnyPostFragment[] => {
  const feed = collectMediaLightboxPosts(environment);
  const currentTarget = getTargetPostForLightbox(current);

  if (!currentTarget || !postHasLightboxMedia(current)) {
    return feed;
  }

  const seed =
    feed.find(
      (post) => getTargetPostForLightbox(post)?.id === currentTarget.id
    ) ?? current;

  const neighbors = feed.filter(
    (post) => getTargetPostForLightbox(post)?.id !== currentTarget.id
  );

  return [seed, ...neighbors];
};

export const extractMediaLightboxPostFromFeedItem = (
  item: unknown
): AnyPostFragment | undefined => {
  if (!item || typeof item !== "object") {
    return undefined;
  }

  const row = item as {
    __typename?: string;
    post?: AnyPostFragment;
    primary?: AnyPostFragment;
    timelineItem?: { primary?: AnyPostFragment };
    variant?: string;
  };

  if (row.__typename === "Post" || row.__typename === "Repost") {
    return row as AnyPostFragment;
  }

  if (
    row.variant === "sidebarIntro" ||
    row.variant === "suggestedGroups" ||
    row.variant === "whoToFollow" ||
    row.variant === "collapsedReposts"
  ) {
    return undefined;
  }

  if (row.variant === "collapsedDuplicateContent" && row.primary) {
    return row.primary;
  }

  if (
    row.post &&
    (row.post.__typename === "Post" || row.post.__typename === "Repost")
  ) {
    return row.post;
  }

  if (
    row.timelineItem?.primary &&
    (row.timelineItem.primary.__typename === "Post" ||
      row.timelineItem.primary.__typename === "Repost")
  ) {
    return row.timelineItem.primary;
  }

  if (
    row.primary &&
    (row.primary.__typename === "Post" || row.primary.__typename === "Repost")
  ) {
    return row.primary;
  }

  return undefined;
};
