import type { ExplorePostFeedVirtualItem } from "@/helpers/collapseAdjacentExploreReposts";
import type { AnyPostFragment } from "@/indexer/generated";

const rememberPublication = (
  ids: Set<string>,
  post: {
    __typename?: string;
    id: unknown;
    repostOf?: { id?: unknown } | null;
  }
): void => {
  ids.add(String(post.id));

  if (post.__typename === "Repost" && post.repostOf?.id != null) {
    ids.add(String(post.repostOf.id));
  }
};

/** Ids already painted in the ranked Explore head, including repost targets. */
export const collectExploreFeedPublicationIds = (
  items: readonly ExplorePostFeedVirtualItem[]
): Set<string> => {
  const ids = new Set<string>();

  for (const item of items) {
    if (item.variant === "post") {
      rememberPublication(ids, item.post);
      continue;
    }

    if (item.variant === "collapsedDuplicateContent") {
      rememberPublication(ids, item.primary);

      for (const duplicate of item.duplicates) {
        rememberPublication(ids, duplicate);
      }

      continue;
    }

    if (item.variant === "collapsedReposts") {
      rememberPublication(ids, item.timelineItem.primary);
    }
  }

  return ids;
};

/**
 * Keeps the reaction-ranked Explore head, then continues with premium posts in
 * publication order. Anything already shown above is left out.
 */
export const appendExplorePremiumContinuation = (
  ranked: readonly ExplorePostFeedVirtualItem[],
  continuationPosts: readonly AnyPostFragment[]
): ExplorePostFeedVirtualItem[] => {
  const seen = collectExploreFeedPublicationIds(ranked);
  const tail: ExplorePostFeedVirtualItem[] = [];

  for (const post of continuationPosts) {
    const id = String(post.id);

    if (seen.has(id)) {
      continue;
    }

    seen.add(id);
    tail.push({ id, post, variant: "post" });
  }

  if (tail.length === 0) {
    return ranked as ExplorePostFeedVirtualItem[];
  }

  return [...ranked, ...tail];
};
