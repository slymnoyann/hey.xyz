import {
  FEED_POST_ID_ATTR,
  getFeedScrollStickyBarHeight
} from "@/helpers/scroll/feedScrollDom";

const FEED_SCROLL_FINE_TUNE_MIN_DELTA_PX = 2;

interface MeasureFeedPostTopOffsetPxOptions {
  colEl: HTMLElement | null;
  containerEl: HTMLElement | null;
  postId: string;
}

/** Current top offset of a post relative to the scrollport, minus sticky bars. */
const measureFeedPostTopOffsetPx = ({
  colEl,
  containerEl,
  postId
}: MeasureFeedPostTopOffsetPxOptions): number | null => {
  const escapedId =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(postId)
      : postId.replace(/"/g, '\\"');
  const targetEl = containerEl?.querySelector(
    `[${FEED_POST_ID_ATTR}="${escapedId}"]`
  ) as HTMLElement | null;

  if (!targetEl) {
    return null;
  }

  const targetRect = targetEl.getBoundingClientRect();
  const colRect = colEl?.getBoundingClientRect();
  const rawOffset = colRect ? targetRect.top - colRect.top : targetRect.top;

  return rawOffset - getFeedScrollStickyBarHeight(colEl);
};

export const applyFeedScrollTop = (
  colEl: HTMLElement | null,
  scrollY: number
): void => {
  const nextTop = Math.max(0, scrollY);

  if (colEl) {
    colEl.scrollTop = nextTop;
    return;
  }

  window.scrollTo(0, nextTop);
};

export const isFeedPostAnchorPositionRestored = ({
  colEl,
  containerEl,
  postId,
  targetTopOffsetPx
}: {
  colEl: HTMLElement | null;
  containerEl: HTMLElement | null;
  postId: string;
  targetTopOffsetPx: number;
}): boolean => {
  const currentTopOffset = measureFeedPostTopOffsetPx({
    colEl,
    containerEl,
    postId
  });

  if (currentTopOffset === null) {
    return false;
  }

  return (
    Math.abs(currentTopOffset - targetTopOffsetPx) <=
    FEED_SCROLL_FINE_TUNE_MIN_DELTA_PX
  );
};

interface ApplyFeedScrollDomFineTuneOptions {
  colEl: HTMLElement | null;
  containerEl: HTMLElement | null;
  postId: string;
  targetTopOffsetPx: number;
}

const applyFeedScrollDomFineTune = ({
  colEl,
  containerEl,
  postId,
  targetTopOffsetPx
}: ApplyFeedScrollDomFineTuneOptions): boolean => {
  const currentTopOffset = measureFeedPostTopOffsetPx({
    colEl,
    containerEl,
    postId
  });

  if (currentTopOffset === null) {
    return false;
  }

  const delta = currentTopOffset - targetTopOffsetPx;

  if (Math.abs(delta) <= FEED_SCROLL_FINE_TUNE_MIN_DELTA_PX) {
    return true;
  }

  if (colEl) {
    colEl.scrollBy({ behavior: "auto", top: delta });
  } else {
    window.scrollBy({ behavior: "auto", top: delta });
  }

  return true;
};

interface ApplyFeedScrollAnchorOptions {
  anchor: {
    postId?: string;
    scrollY: number;
    topOffsetPx?: number;
  };
  colEl: HTMLElement | null;
  containerEl: HTMLElement | null;
}

/**
 * Restores a feed to a saved anchor in two steps: write the coarse offset, then
 * nudge the anchored post back to the exact top offset it had when the reader
 * left. The second step is what survives list height changes — the coarse
 * offset alone drifts whenever items above the anchor render at a new height.
 *
 * Returns true once the post sits within tolerance, or when the anchor carries
 * no post to align against.
 */
export const applyFeedScrollAnchor = ({
  anchor,
  colEl,
  containerEl
}: ApplyFeedScrollAnchorOptions): boolean => {
  applyFeedScrollTop(colEl, anchor.scrollY);

  const { postId, topOffsetPx } = anchor;

  if (!postId || topOffsetPx == null) {
    return true;
  }

  return applyFeedScrollDomFineTune({
    colEl,
    containerEl,
    postId,
    targetTopOffsetPx: topOffsetPx
  });
};
