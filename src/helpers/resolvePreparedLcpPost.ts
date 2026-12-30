import { HIGHLIGHTS_MIN_ENGAGEMENT_SCORE } from "@/data/highlightsFeed";
import {
  collapseAdjacentExploreReposts,
  type ExplorePostFeedVirtualItem
} from "@/helpers/collapseAdjacentExploreReposts";
import { filterVisibleHomeFeedAnyPosts } from "@/helpers/filterVisibleHomeFeed";
import { filterLowSubstanceHighlightsPosts } from "@/helpers/isLowSubstanceHighlightsPost";
import { partitionPreservingRelativeOrder } from "@/helpers/partitionPreservingRelativeOrder";
import {
  type PostLcpImageSources,
  resolvePostLcpImage
} from "@/helpers/resolvePostLcpImage";
import { prepareHighlightsExploreFeedItems } from "@/helpers/sortExploreFeedItemsByReactions";
import type { AnyPostFragment } from "@/indexer/generated";

interface ResolvePreparedLcpPostOptions {
  suppressedAuthorAddresses?: ReadonlySet<string>;
}

/** The post a virtual row paints, or null for non-post rows. */
const readFeedItemPost = (
  item: ExplorePostFeedVirtualItem
): AnyPostFragment | null => {
  if (item.variant === "post") {
    return item.post;
  }

  if (item.variant === "collapsedDuplicateContent") {
    return item.primary;
  }

  if (item.variant === "collapsedReposts") {
    return item.timelineItem.primary;
  }

  return null;
};

const readFeedItemAuthorAddress = (
  item: ExplorePostFeedVirtualItem
): string | null => {
  const post = readFeedItemPost(item);

  if (!post) {
    return null;
  }

  const address = post.author?.address;

  return typeof address === "string" ? address.toLowerCase() : null;
};

/**
 * The Discover preload used to walk the rank order, but Discover paints a
 * filtered list: muted authors, low-substance posts, engagement thresholds, and
 * repost collapsing all drop or reorder rows. That mismatch preloaded a URL the
 * page never showed as LCP.
 *
 * This mirrors the paint pipeline exactly and returns the first painted post
 * that carries a real image, so the warmed bytes belong to the visible row.
 */
export const resolvePreparedLcpPost = (
  posts: readonly AnyPostFragment[],
  options: ResolvePreparedLcpPostOptions = {}
): AnyPostFragment | null => {
  if (posts.length === 0) {
    return null;
  }

  const visible = filterVisibleHomeFeedAnyPosts([...posts]);
  const substantial = filterLowSubstanceHighlightsPosts(visible);
  const collapsed = collapseAdjacentExploreReposts(substantial);
  const prepared = prepareHighlightsExploreFeedItems(
    collapsed,
    HIGHLIGHTS_MIN_ENGAGEMENT_SCORE,
    { preserveRankOrder: true }
  );
  const suppressed = options.suppressedAuthorAddresses;
  const ordered = suppressed
    ? partitionPreservingRelativeOrder(prepared, (item) => {
        const address = readFeedItemAuthorAddress(item);

        return address !== null && suppressed.has(address);
      })
    : prepared;

  for (const item of ordered) {
    const post = readFeedItemPost(item);

    if (!post) {
      continue;
    }

    const sources: PostLcpImageSources | null = resolvePostLcpImage(post);

    // Link-preview / oEmbed covers paint as the first-row LCP when the post has
    // no attachment — skip them and preload walks to a later ImageKit tile.
    if (
      sources?.kind === "image" ||
      sources?.kind === "link-preview" ||
      sources?.kind === "video-poster"
    ) {
      return post;
    }
  }

  return null;
};

export default resolvePreparedLcpPost;
