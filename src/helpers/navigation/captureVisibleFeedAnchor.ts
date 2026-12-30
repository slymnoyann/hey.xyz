import { GroupProfileFeedType, HomeFeedType } from "@/data/enums";
import { persistFeedScrollAnchorSnapshot } from "@/helpers/feedScrollAnchor";
import { buildHomeFeedCacheKey } from "@/helpers/homeFeedCacheKey";
import { isHomePinnedAllPostsId } from "@/helpers/homeGroupFeedTab";
import {
  FEED_POST_ID_ATTR,
  getFeedScrollStickyBarHeight
} from "@/helpers/scroll/feedScrollDom";

export interface VisibleFeedAnchor {
  postId: string;
  topOffsetPx: number;
}

/**
 * Finds the topmost visible feed post and its offset below sticky chrome in a
 * single O(log N) pass. Vertical feeds render `[data-feed-post-id]` in top-to-
 * bottom order, so binary searching avoids O(N) `getBoundingClientRect()` calls
 * synchronously on tap when scrolled far down a feed.
 */
export const readVisibleFeedAnchorFromColumn = (
  columnEl: HTMLElement
): VisibleFeedAnchor | null => {
  const posts = columnEl.querySelectorAll(`[${FEED_POST_ID_ATTR}]`);
  const count = posts.length;

  if (count === 0) {
    return null;
  }

  const colRect = columnEl.getBoundingClientRect();
  const stickyBarHeight = getFeedScrollStickyBarHeight(columnEl);
  const visibleTop = colRect.top + stickyBarHeight;

  let lo = 0;
  let hi = count - 1;
  let firstCandidate = count;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const rect = (posts[mid] as HTMLElement).getBoundingClientRect();

    if (rect.bottom > visibleTop) {
      firstCandidate = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }

  if (firstCandidate >= count) {
    return null;
  }

  let bestPostId: string | null = null;
  let bestTopOffset = Number.POSITIVE_INFINITY;
  const start = Math.max(0, firstCandidate - 1);

  for (let i = start; i < count; i++) {
    const element = posts[i] as HTMLElement;
    const postId = element.getAttribute(FEED_POST_ID_ATTR);

    if (!postId) {
      continue;
    }

    const rect = element.getBoundingClientRect();

    if (rect.bottom <= visibleTop) {
      continue;
    }

    if (rect.top >= colRect.bottom) {
      break;
    }

    const topOffset = rect.top - visibleTop;

    if (topOffset < bestTopOffset) {
      bestTopOffset = topOffset;
      bestPostId = postId;
    }
  }

  if (!bestPostId || !Number.isFinite(bestTopOffset)) {
    return null;
  }

  return { postId: bestPostId, topOffsetPx: bestTopOffset };
};

export const readVisibleFeedPostIdFromColumn = (
  columnEl: HTMLElement
): string | null => readVisibleFeedAnchorFromColumn(columnEl)?.postId ?? null;

export const captureVisibleFeedAnchorFromColumn = (
  virtuaCacheKey: string,
  columnEl: HTMLElement
): void => {
  const scrollY = columnEl.scrollTop;
  const visibleAnchor = readVisibleFeedAnchorFromColumn(columnEl);

  persistFeedScrollAnchorSnapshot(virtuaCacheKey, {
    capturedAt: Date.now(),
    postId: visibleAnchor?.postId,
    scrollY,
    topOffsetPx: visibleAnchor?.topOffsetPx
  });
};

/** Must match `HomePostFeed` `kind` → `buildHomeFeedCacheKey(kind)`. */
export const homeTabVirtuaCacheKey = (tab: HomeFeedType): string | null => {
  switch (tab) {
    case HomeFeedType.ALL_POSTS:
      return buildHomeFeedCacheKey("for-you");
    case HomeFeedType.FOLLOWING:
      // Timeline uses kind="following-sg".
      return buildHomeFeedCacheKey("following-sg");
    case HomeFeedType.HIGHLIGHTS:
      // HomeHighlights uses kind="highlights-sg".
      return buildHomeFeedCacheKey("highlights-sg");
    default:
      return null;
  }
};

/** Must match `HomePinnedAllPosts` `virtuaCacheKey`. */
export const HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY =
  "window-feed:home-pinned-all-posts-v2";

/** Must match `GroupFeed` `virtuaCacheKey`. */
export const groupFeedVirtuaCacheKey = (
  feedAddress: string,
  type: GroupProfileFeedType = GroupProfileFeedType.Feed
): string =>
  `window-feed:group-${feedAddress.toLowerCase()}-${type.toLowerCase()}`;

interface ResolveHomeFeedVirtuaCacheKeyInput {
  feedType: HomeFeedType;
  activeGroupAddress: string | null;
  groupFeedAddress?: string | null;
}

/**
 * Virtua key of the home list currently selected — built-in tabs, pinned All
 * Posts, or a pinned community feed. Capture and POP restore must use this,
 * not `homeTabVirtuaCacheKey(feedType)` alone.
 */
export const resolveHomeFeedVirtuaCacheKey = ({
  feedType,
  activeGroupAddress,
  groupFeedAddress
}: ResolveHomeFeedVirtuaCacheKeyInput): string | null => {
  if (isHomePinnedAllPostsId(activeGroupAddress)) {
    return HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY;
  }

  if (activeGroupAddress) {
    if (!groupFeedAddress) {
      return null;
    }

    return groupFeedVirtuaCacheKey(groupFeedAddress, GroupProfileFeedType.Feed);
  }

  return homeTabVirtuaCacheKey(feedType);
};
