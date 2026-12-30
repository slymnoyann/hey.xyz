import type { ApolloClient } from "@apollo/client";
import type { ExplorePostFeedVirtualItem } from "@/helpers/collapseAdjacentExploreReposts";
import { isRepost } from "@/helpers/postHelpers";
import { prefetchNavigationTarget } from "@/helpers/prefetchNavigationTarget";
import { isSidebarIntroFeedItem } from "@/helpers/sidebarIntroFeedCards";
import { isSuggestedGroupsFeedItem } from "@/helpers/suggestedGroupsFeed";
import type {
  AnyPostFragment,
  TimelineItemFragment
} from "@/indexer/generated";

const DEFAULT_LIMIT = 5;

const resolvePostSlug = (
  post: AnyPostFragment | null | undefined
): string | null => {
  if (!post) {
    return null;
  }

  if (isRepost(post)) {
    return post.repostOf?.slug ?? post.slug ?? null;
  }

  return post.slug ?? null;
};

const collectSlugFromExploreRow = (
  row: ExplorePostFeedVirtualItem
): string | null => {
  if (row.variant === "post") {
    return resolvePostSlug(row.post);
  }

  if (row.variant === "collapsedDuplicateContent") {
    return resolvePostSlug(row.primary);
  }

  if (row.variant === "collapsedReposts") {
    return resolvePostSlug(row.timelineItem.primary);
  }

  return null;
};

export const prefetchExploreFeedPostSlugs = (
  client: ApolloClient<object>,
  items: readonly ExplorePostFeedVirtualItem[],
  limit = DEFAULT_LIMIT
): void => {
  let count = 0;

  for (const row of items) {
    if (count >= limit) {
      return;
    }

    const slug = collectSlugFromExploreRow(row);

    if (!slug) {
      continue;
    }

    prefetchNavigationTarget(client, `/posts/${slug}`);
    count += 1;
  }
};

export const prefetchTimelineFeedPostSlugs = (
  client: ApolloClient<object>,
  items: readonly (TimelineItemFragment | { variant: string })[],
  limit = DEFAULT_LIMIT
): void => {
  let count = 0;

  for (const row of items) {
    if (count >= limit) {
      return;
    }

    if (isSidebarIntroFeedItem(row) || isSuggestedGroupsFeedItem(row)) {
      continue;
    }

    const timelineItem = row as TimelineItemFragment;
    const slug = resolvePostSlug(timelineItem.primary);

    if (!slug) {
      continue;
    }

    prefetchNavigationTarget(client, `/posts/${slug}`);
    count += 1;
  }
};
