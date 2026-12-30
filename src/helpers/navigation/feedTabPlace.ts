import {
  resumeScrollAnchoring,
  suspendScrollAnchoring
} from "@/helpers/feedHeightAnchor";
import {
  FEED_POST_ID_ATTR,
  getFeedScrollStickyBarHeight
} from "@/helpers/scroll/feedScrollDom";
import { isFeedAnchorExpired } from "@/helpers/scroll/ScrollStateRepository";
import { holdSlidingHeader } from "@/helpers/scroll/slidingHeader";

/** Where the reader was in a feed tab when they went to another one. */
export interface FeedTabPlace {
  capturedAt: number;
  /** The first post on screen, and how far under the column's top it began. */
  postId: string | null;
  postTopPx: number;
  scrollTop: number;
}

interface FeedTabElements {
  /** The scrolling column. */
  colEl: HTMLElement;
  /** The tab's own part of it: everything under the tab bar and composer. */
  panelEl: HTMLElement;
}

/** Rows above the post are still being measured for a few frames. */
const SETTLE_FRAMES = 8;
const ALIGN_TOLERANCE_PX = 1;
/** How long a list may take to appear before its place is given up. */
const LIST_WAIT_MS = 2500;
const READER_INPUT = ["keydown", "pointerdown", "touchstart", "wheel"] as const;
const HOLD_REASON = "feed-tab";

// In memory on purpose: a reload starts every tab from its beginning.
const places = new Map<string, FeedTabPlace>();
let hasSwitched = false;

/** False until the first tab switch: until then the page is on its cold load. */
export const hasSwitchedFeedTab = (): boolean => hasSwitched;

export const markFeedTabSwitched = (): void => {
  hasSwitched = true;
};

export const readFeedTabPlace = (cacheKey: string): FeedTabPlace | null => {
  const place = places.get(cacheKey);

  if (!place) {
    return null;
  }

  if (isFeedAnchorExpired(place.capturedAt)) {
    places.delete(cacheKey);
    return null;
  }

  return place;
};

/** The list has to draw every row, or the post to return to is missing. */
export const hasFeedTabPlace = (cacheKey: string): boolean =>
  readFeedTabPlace(cacheKey)?.postId != null;

export const forgetFeedTabPlace = (cacheKey: string): void => {
  places.delete(cacheKey);
};

/**
 * How far under the column's top the panel lies, without the few pixels its
 * entrance animation still moves it by.
 */
const panelTopPx = ({ colEl, panelEl }: FeedTabElements): number => {
  const parentEl = panelEl.offsetParent ?? colEl;

  return (
    parentEl.getBoundingClientRect().top +
    panelEl.offsetTop -
    colEl.getBoundingClientRect().top
  );
};

/** How far under the column's top a post in the panel lies. */
const postTopPxOf = (elements: FeedTabElements, post: HTMLElement): number =>
  post.getBoundingClientRect().top -
  elements.panelEl.getBoundingClientRect().top +
  panelTopPx(elements);

/** Scroll offset at which the tab's first row sits right under the tab bar. */
export const measureFeedTabStart = ({
  colEl,
  panelEl
}: FeedTabElements): number => {
  // The last bar is the tabs. Whatever stands above them, they stick where
  // their own style says.
  const tabsEl = [
    ...colEl.querySelectorAll<HTMLElement>("[data-sticky-feed-bar]")
  ]
    .filter((bar) => bar.offsetHeight > 0)
    .at(-1);
  const stuckBottom = tabsEl
    ? (Number.parseFloat(getComputedStyle(tabsEl).top) || 0) +
      tabsEl.offsetHeight
    : 0;
  const panelTop = panelTopPx({ colEl, panelEl });

  return Math.max(0, Math.round(colEl.scrollTop + panelTop - stuckBottom));
};

/** Moves the column without the page header taking it for the reader's scroll. */
export const moveFeedColumn = (colEl: HTMLElement, scrollTop: number): void => {
  colEl.scrollTop = scrollTop;
  holdSlidingHeader(colEl);
};

export const rememberFeedTabPlace = (
  cacheKey: string,
  elements: FeedTabElements
): void => {
  const { colEl, panelEl } = elements;

  // Still inside the page's top: there is nothing to return to.
  if (colEl.scrollTop <= measureFeedTabStart(elements)) {
    places.delete(cacheKey);
    return;
  }

  const visibleTop =
    colEl.getBoundingClientRect().top + getFeedScrollStickyBarHeight(colEl);
  let postId: string | null = null;
  let postTopPx = 0;

  for (const post of panelEl.querySelectorAll<HTMLElement>(
    `[${FEED_POST_ID_ATTR}]`
  )) {
    if (post.getBoundingClientRect().bottom > visibleTop) {
      postId = post.getAttribute(FEED_POST_ID_ATTR);
      postTopPx = postTopPxOf(elements, post);
      break;
    }
  }

  places.set(cacheKey, {
    capturedAt: Date.now(),
    postId,
    postTopPx,
    scrollTop: colEl.scrollTop
  });
};

const alignPost = (
  elements: FeedTabElements,
  { postId, postTopPx }: FeedTabPlace
): boolean => {
  const post = elements.panelEl.querySelector<HTMLElement>(
    `[${FEED_POST_ID_ATTR}="${CSS.escape(postId ?? "")}"]`
  );

  if (!post) {
    return false;
  }

  const delta = postTopPxOf(elements, post) - postTopPx;

  if (Math.abs(delta) > ALIGN_TOLERANCE_PX) {
    moveFeedColumn(elements.colEl, elements.colEl.scrollTop + delta);
  }

  return true;
};

/** Calls back once: at the reader's next gesture, or after `timeoutMs`. */
const untilReaderActs = (
  callback: () => void,
  timeoutMs: number
): (() => void) => {
  const stop = (): void => {
    window.clearTimeout(timeout);

    for (const type of READER_INPUT) {
      window.removeEventListener(type, run, { capture: true });
    }
  };
  const run = (): void => {
    stop();
    callback();
  };
  const timeout = window.setTimeout(run, timeoutMs);

  for (const type of READER_INPUT) {
    window.addEventListener(type, run, { capture: true, passive: true });
  }

  return stop;
};

/**
 * A new tab's rows do not all come at once, and some land above others. The
 * browser then keeps whatever row it saw first in place and scrolls the list
 * away under the reader: replies opened 2000px down. Until the list has settled
 * or the reader moves, the column stays where it was put.
 */
export const holdFeedTabStill = (colEl: HTMLElement): (() => void) => {
  suspendScrollAnchoring(colEl, HOLD_REASON);

  const resume = (): void => {
    stop();
    resumeScrollAnchoring(colEl, HOLD_REASON);
  };
  const stop = untilReaderActs(resume, LIST_WAIT_MS);

  return resume;
};

/**
 * Puts the post the reader left back where it was, as soon as the list has it,
 * and holds it there while the rows above get their real heights. The reader's
 * own next gesture ends it at once. Returns a cancel function, after which
 * `onEnd` is not called.
 */
export const returnToFeedTabPlace = (
  elements: FeedTabElements,
  place: FeedTabPlace,
  onEnd: () => void
): (() => void) => {
  let frame = 0;
  let framesLeft = SETTLE_FRAMES;
  let isOver = false;

  // Rows above the post get their real height during the frame's own layout.
  // The observer reports that before the frame is painted; an animation frame
  // alone corrected it one frame late, and another post flashed by.
  const resizeObserver =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(() => {
          alignPost(elements, place);
        });

  const cancel = (): void => {
    isOver = true;
    cancelAnimationFrame(frame);
    stopWaiting();
    observer?.disconnect();
    resizeObserver?.disconnect();
  };

  const end = (): void => {
    if (!isOver) {
      cancel();
      onEnd();
    }
  };

  const settle = (): void => {
    framesLeft -= 1;

    if (!alignPost(elements, place) || framesLeft <= 0) {
      end();
      return;
    }

    frame = requestAnimationFrame(settle);
  };

  const start = (): boolean => {
    if (!alignPost(elements, place)) {
      return false;
    }

    observer?.disconnect();
    resizeObserver?.observe(elements.panelEl);
    frame = requestAnimationFrame(settle);
    return true;
  };

  // Runs before the paint that shows the list, so its top is never seen.
  const observer =
    typeof MutationObserver === "undefined"
      ? null
      : new MutationObserver(() => {
          start();
        });
  const stopWaiting = untilReaderActs(end, LIST_WAIT_MS);

  if (!start()) {
    observer?.observe(elements.panelEl, { childList: true, subtree: true });
  }

  return cancel;
};
