import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { motionMs } from "@/helpers/motion";
import { isDirectOverlayChildOfHome } from "@/helpers/navigation/homeKeepAlivePaths";
import { prefersReducedMotion } from "@/helpers/navigation/sharedElementMorph";

/** The page on top and the feed that waits underneath, both real elements. */
export interface PageStage {
  /** The page over the feed: a post, a profile, a community. */
  overlayEl: HTMLElement;
  underEl: HTMLElement;
}

export const PAGE_SLIDE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
export const PAGE_SLIDE_SHADOW = "-16px 0 32px rgb(0 0 0 / 0.22)";
/** The page underneath drifts a little, as if it lay deeper. */
const UNDER_SHIFT_PERCENT = -22;
const UNDER_SHIFT = `translate3d(${UNDER_SHIFT_PERCENT}%, 0, 0)`;
const AT_REST = "translate3d(0, 0, 0)";
const OFF_SCREEN = "translate3d(100%, 0, 0)";
/** Between two pages that share the place over the feed. */
const NUDGE_PX = 36;
/** The route change that removes the page takes a frame or two. */
const GONE_TIMEOUT_MS = 600;
const FRAMELESS_MARGIN_MS = 200;

/** Read by `COVERED_LAYER_CLASS`: the covered feed shows while a page moves. */
const UNDER_SHOWN_ATTR = "data-under-page";

/**
 * A feed kept mounted under a page is not painted, except while that page is on
 * its way in or out. An attribute, not state: drawing the feed again for it
 * cost more than the movement.
 */
export const COVERED_LAYER_CLASS =
  "invisible opacity-0 in-data-under-page:visible in-data-under-page:opacity-100";

/** The page underneath, while a finger holds the upper one `progress` away. */
export const underPageTransform = (progress: number): string =>
  `translate3d(${UNDER_SHIFT_PERCENT * (1 - progress)}%, 0, 0)`;

export const showUnderPage = (underEl: HTMLElement, isShown: boolean): void => {
  underEl.toggleAttribute(UNDER_SHOWN_ATTR, isShown);
};

/**
 * Phones only. A computer has its own view transition, and a tablet keeps its
 * menu in place next to a much wider page.
 */
const canSlide = (): boolean =>
  typeof window !== "undefined" &&
  typeof Element.prototype.animate === "function" &&
  document.visibilityState !== "hidden" &&
  window.matchMedia(MOBILE_MAX_WIDTH_QUERY).matches &&
  !prefersReducedMotion();

interface Slide {
  /** Takes the animations off and leaves the page where it belongs. */
  end: () => void;
  /** False when another movement or a new page took over. */
  finished: Promise<boolean>;
}

let stage: PageStage | null = null;
/** The history entry that brought the page over the feed. */
let openedAtIndex: number | null = null;
let running: Slide | null = null;
/** Set from the back button's press until the router has gone back. */
let isLeaving = false;
let isGoingBack = false;

const historyIndex = (): number | null => {
  const index = (globalThis.window?.history.state as { idx?: unknown } | null)
    ?.idx;

  return typeof index === "number" ? index : null;
};

/** Tells the back button what is on screen; null once the page is gone. */
export const setPageStage = (next: PageStage | null): void => {
  stage = next;

  if (!next) {
    openedAtIndex = null;
  }
};

/** True when one step back leads to the feed that lies right underneath. */
export const isRightOverFeed = (): boolean =>
  stage !== null &&
  (openedAtIndex === null
    ? isDirectOverlayChildOfHome()
    : openedAtIndex === historyIndex());

const play = (
  { overlayEl, underEl }: PageStage,
  isOpening: boolean,
  duration: number
): Slide => {
  // Turned around half way, the page goes back from where it is.
  const from = running && {
    over: getComputedStyle(overlayEl).transform,
    under: getComputedStyle(underEl).transform
  };
  running?.end();
  showUnderPage(underEl, true);
  overlayEl.style.boxShadow = PAGE_SLIDE_SHADOW;

  const timing = {
    duration,
    easing: PAGE_SLIDE_EASING,
    fill: "both"
  } as const;
  const animations = [
    overlayEl.animate(
      [
        { transform: from?.over ?? (isOpening ? OFF_SCREEN : AT_REST) },
        { transform: isOpening ? AT_REST : OFF_SCREEN }
      ],
      timing
    ),
    underEl.animate(
      [
        { transform: from?.under ?? (isOpening ? AT_REST : UNDER_SHIFT) },
        { transform: isOpening ? UNDER_SHIFT : AT_REST }
      ],
      timing
    )
  ];

  const slide: Slide = {
    end: () => {
      if (running !== slide) {
        return;
      }

      running = null;

      for (const animation of animations) {
        animation.cancel();
      }

      overlayEl.style.boxShadow = "";
      showUnderPage(underEl, false);
    },
    finished: Promise.race([
      Promise.all(animations.map(({ finished }) => finished)),
      // Without frames (the tab went to the background) nothing finishes.
      new Promise((resolve) => {
        window.setTimeout(resolve, duration + FRAMELESS_MARGIN_MS);
      })
    ]).then(
      () => running === slide,
      () => false
    )
  };
  running = slide;

  return slide;
};

/** A page has just been put over the feed: it comes in from the right. */
export const slidePageIn = (opened: PageStage): void => {
  openedAtIndex = historyIndex();

  if (canSlide()) {
    const slide = play(opened, true, motionMs("slow"));
    void slide.finished.then(slide.end);
  }
};

/**
 * Slides the page off the feed, then calls `goBack`. Everything that is not a
 * page right over the feed goes back at once.
 */
export const slidePageOut = (goBack: () => void): void => {
  // A second press while the page is leaving would go back twice.
  if (isLeaving) {
    return;
  }

  if (!stage || !canSlide() || !isRightOverFeed()) {
    isGoingBack = true;
    goBack();
    return;
  }

  isLeaving = true;
  const slide = play(stage, false, motionMs("base"));
  void slide.finished.then((isDone) => {
    if (!isDone) {
      isLeaving = false;
      return;
    }

    goBack();
    // The page stays off screen until the router has taken it away.
    window.setTimeout(() => {
      isLeaving = false;
      slide.end();
    }, GONE_TIMEOUT_MS);
  });
};

/** The address changed: whatever was moving is where it belongs now. */
export const settlePageSlide = (): void => {
  isLeaving = false;
  running?.end();
};

/** One page over the feed replaced another: the new one settles into place. */
export const nudgePageIn = (
  contentEl: HTMLElement | null,
  isBack: boolean
): void => {
  if (!contentEl || !canSlide()) {
    return;
  }

  contentEl.animate(
    [
      {
        opacity: 0.4,
        transform: `translate3d(${isBack ? -NUDGE_PX : NUDGE_PX}px, 0, 0)`
      },
      { opacity: 1, transform: AT_REST }
    ],
    { duration: motionMs("base"), easing: PAGE_SLIDE_EASING }
  );
};

/** Whether the page's own back button caused the navigation that just ran. */
export const takeInAppBack = (): boolean => {
  const wasGoingBack = isGoingBack;
  isGoingBack = false;

  return wasGoingBack;
};
