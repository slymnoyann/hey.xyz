import { useEffect, useMemo, useRef } from "react";
import {
  getHighlightsWindowCutoffMs,
  HIGHLIGHTS_MIN_ENGAGEMENT_SCORE
} from "@/data/highlightsFeed";
import type { ExplorePostFeedVirtualItem } from "@/helpers/collapseAdjacentExploreReposts";
import { collapseAdjacentExploreReposts } from "@/helpers/collapseAdjacentExploreReposts";
import { filterAnyPostsWithinHighlightsWindow } from "@/helpers/filterHighlightsWindowPosts";
import { shouldShowInHeyHomeFeed } from "@/helpers/filterVisibleHomeFeed";
import {
  filterLowSubstanceHighlightsPosts,
  isLowSubstanceHighlightsPost
} from "@/helpers/isLowSubstanceHighlightsPost";
import { partitionPreservingRelativeOrder } from "@/helpers/partitionPreservingRelativeOrder";
import {
  explainPaintedHighlightsDrop,
  retainPaintedHighlightsItems
} from "@/helpers/retainPaintedHighlightsItems";
import { prepareHighlightsExploreFeedItems } from "@/helpers/sortExploreFeedItemsByReactions";
import type { AnyPostFragment } from "@/indexer/generated";
import useNotInterestedAuthorSessionStore from "@/store/non-persisted/post/useNotInterestedAuthorSessionStore";

const EMPTY_PREPARED_HIGHLIGHTS_ITEMS: ExplorePostFeedVirtualItem[] = [];

const readHighlightsItemPost = (
  item: ExplorePostFeedVirtualItem
): AnyPostFragment | null => {
  if (item.variant === "post") {
    return item.post;
  }

  if (
    item.variant === "collapsedDuplicateContent" &&
    (item.primary.__typename === "Post" || item.primary.__typename === "Repost")
  ) {
    return item.primary;
  }

  if (item.variant === "collapsedReposts") {
    return item.timelineItem.primary as AnyPostFragment;
  }

  return null;
};

const containedHighlightsPostIds = (
  item: ExplorePostFeedVirtualItem
): string[] => {
  if (item.variant === "collapsedReposts") {
    return [
      item.timelineItem.primary.id,
      ...item.timelineItem.reposts.map((repost) => repost.id)
    ];
  }

  if (item.variant === "collapsedDuplicateContent") {
    return [
      item.primary.id,
      ...item.duplicates.map((duplicate) => duplicate.id)
    ];
  }

  if (item.variant === "post") {
    return [item.post.id];
  }

  return [item.id];
};

const readExploreFeedItemAuthorAddress = (
  item: ExplorePostFeedVirtualItem
): string | null => {
  if (item.variant === "collapsedReposts") {
    return item.timelineItem.primary.author.address;
  }

  if (item.variant === "collapsedDuplicateContent") {
    if (
      item.primary.__typename === "Post" ||
      item.primary.__typename === "Repost"
    ) {
      return item.primary.author.address;
    }

    return null;
  }

  if (item.variant === "post") {
    return item.post.author.address;
  }

  return null;
};

interface UsePreparedHighlightsFeedResult {
  isReady: boolean;
  isVerifying: boolean;
  items: ExplorePostFeedVirtualItem[];
}

/**
 * Paint the ranked Discover snapshot. Rank order is frozen at fetch time;
 * later tip/like cache writes only update counts, not row position.
 */
export const usePreparedHighlightsFeed = (
  filteredPosts: AnyPostFragment[]
): UsePreparedHighlightsFeedResult => {
  const { addresses: suppressedAuthors } = useNotInterestedAuthorSessionStore();
  const paintedItemsRef = useRef<ExplorePostFeedVirtualItem[]>([]);
  const loggedDropIdsRef = useRef(new Set<string>());
  const pendingDropsRef = useRef<{ id: string; rule: string }[]>([]);
  const items = useMemo(() => {
    if (filteredPosts.length === 0) {
      return paintedItemsRef.current.length > 0
        ? paintedItemsRef.current
        : EMPTY_PREPARED_HIGHLIGHTS_ITEMS;
    }

    const windowPosts = filterAnyPostsWithinHighlightsWindow(
      filteredPosts,
      getHighlightsWindowCutoffMs()
    );
    const substancePosts = filterLowSubstanceHighlightsPosts(windowPosts);
    const collapsed = collapseAdjacentExploreReposts(substancePosts);
    const prepared = prepareHighlightsExploreFeedItems(
      collapsed,
      HIGHLIGHTS_MIN_ENGAGEMENT_SCORE,
      { preserveRankOrder: true }
    );
    const partitioned = partitionPreservingRelativeOrder(prepared, (item) => {
      const address = readExploreFeedItemAuthorAddress(item);

      return (
        typeof address === "string" &&
        suppressedAuthors.has(address.toLowerCase())
      );
    });
    const inputIds = new Set(filteredPosts.map((post) => post.id));
    const windowIds = new Set(windowPosts.map((post) => post.id));
    const collapsedIds = new Set(collapsed.map((item) => item.id));
    const preparedIds = new Set(prepared.map((item) => item.id));
    const outputIds = new Set(partitioned.map((item) => item.id));
    const drops: { id: string; rule: string }[] = [];
    const retained = retainPaintedHighlightsItems(
      paintedItemsRef.current,
      partitioned,
      {
        containedIds: containedHighlightsPostIds,
        onDrop: (item) => {
          const post = readHighlightsItemPost(item);
          const postId = post?.id ?? null;

          drops.push({
            id: item.id,
            rule: explainPaintedHighlightsDrop({
              collapsed: collapsedIds.has(item.id),
              engagement: preparedIds.has(item.id),
              inInput: postId ? inputIds.has(postId) : false,
              lowSubstance: post ? isLowSubstanceHighlightsPost(post) : false,
              suppressed: preparedIds.has(item.id) && !outputIds.has(item.id),
              visible: post ? shouldShowInHeyHomeFeed(post) : true,
              withinWindow: postId
                ? windowIds.has(postId) ||
                  filterAnyPostsWithinHighlightsWindow([
                    post as AnyPostFragment
                  ]).length > 0
                : false
            })
          });
        }
      }
    );

    pendingDropsRef.current = drops;
    paintedItemsRef.current = retained;

    return retained;
  }, [filteredPosts, suppressedAuthors]);

  useEffect(() => {
    for (const drop of pendingDropsRef.current) {
      if (loggedDropIdsRef.current.has(drop.id)) {
        continue;
      }

      loggedDropIdsRef.current.add(drop.id);
      console.info("[hey] painted highlights card removed", drop);
    }
  }, [items]);

  return {
    isReady: true,
    isVerifying: false,
    items
  };
};

export default usePreparedHighlightsFeed;
