import { type RefObject, type TouchEvent, useCallback, useRef } from "react";
import { hapticSelection } from "@/helpers/haptics";
import { motionMs } from "@/helpers/motion";
import { PAGE_SLIDE_EASING } from "@/helpers/navigation/pageSlide";
import {
  INTERACTIVE_POP_EDGE_PX,
  prefersReducedMotion
} from "@/helpers/navigation/sharedElementMorph";

/** The finger goes sideways for sure, not down with a slant. */
const LOCK_PX = 12;
const SIDEWAYS_BIAS = 1.4;
const SWITCH_PX = 70;
/** A short, quick flick counts as well. */
const FLICK_PX = 30;
const FLICK_PX_PER_MS = 0.5;
/** The panel gives way under the finger without coming along all the way. */
const FOLLOW = 0.45;
const FOLLOW_MAX_PX = 72;
/** …and hardly at all where there is no tab to go to. */
const FOLLOW_AT_END = 0.12;
const LEFT_PANEL_RESET_MS = 500;

interface TabSwipeGesture {
  isSideways: boolean | null;
  startedAt: number;
  x: number;
  y: number;
}

interface UseTabSwipeOptions {
  /** Neighbours in the order of the tab bar; null at its ends. */
  nextTab: string | null;
  onSwipe: (tab: string) => void;
  panelRef: RefObject<HTMLElement | null>;
  previousTab: string | null;
}

interface TabSwipeHandlers {
  onTouchCancel: () => void;
  onTouchEnd: (event: TouchEvent<HTMLElement>) => void;
  onTouchMove: (event: TouchEvent<HTMLElement>) => void;
  onTouchStart: (event: TouchEvent<HTMLElement>) => void;
}

/** Rows that scroll sideways on their own keep the gesture. */
const isSuppressed = ({ target }: TouchEvent<HTMLElement>): boolean =>
  target instanceof Element &&
  Boolean(target.closest("[data-suppress-home-feed-swipe]"));

/**
 * Swiping between feed tabs. The panel follows the finger, so the reader feels
 * that something is there before letting go; let go early, it springs back.
 * Written straight to the element: a render per move would draw the whole feed.
 */
export const useTabSwipe = ({
  nextTab,
  onSwipe,
  panelRef,
  previousTab
}: UseTabSwipeOptions): TabSwipeHandlers => {
  const gestureRef = useRef<TabSwipeGesture | null>(null);

  const springBack = useCallback((): void => {
    const panelEl = panelRef.current;
    const transform = panelEl?.style.transform;
    gestureRef.current = null;

    if (!panelEl || !transform) {
      return;
    }

    panelEl.style.transform = "";

    if (!prefersReducedMotion()) {
      panelEl.animate([{ transform }, { transform: "none" }], {
        duration: motionMs("base"),
        easing: PAGE_SLIDE_EASING
      });
    }
  }, [panelRef]);

  const onTouchStart = (event: TouchEvent<HTMLElement>): void => {
    const touch = event.touches[0];

    // The browser's own back and forward gestures begin at the edges.
    if (
      event.touches.length !== 1 ||
      isSuppressed(event) ||
      touch.clientX < INTERACTIVE_POP_EDGE_PX ||
      touch.clientX > window.innerWidth - INTERACTIVE_POP_EDGE_PX
    ) {
      springBack();
      return;
    }

    gestureRef.current = {
      isSideways: null,
      startedAt: event.timeStamp,
      x: touch.clientX,
      y: touch.clientY
    };
  };

  const onTouchMove = (event: TouchEvent<HTMLElement>): void => {
    const gesture = gestureRef.current;
    const touch = event.touches[0];

    if (!gesture || gesture.isSideways === false || !touch) {
      return;
    }

    const dx = touch.clientX - gesture.x;
    const dy = touch.clientY - gesture.y;

    if (gesture.isSideways === null) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < LOCK_PX) {
        return;
      }

      gesture.isSideways = Math.abs(dx) >= Math.abs(dy) * SIDEWAYS_BIAS;

      if (!gesture.isSideways) {
        return;
      }
    }

    if (!panelRef.current || prefersReducedMotion()) {
      return;
    }

    const hasTab = dx < 0 ? nextTab : previousTab;
    const offset = Math.min(
      Math.abs(dx) * (hasTab ? FOLLOW : FOLLOW_AT_END),
      FOLLOW_MAX_PX
    );
    panelRef.current.style.transform = `translate3d(${Math.sign(dx) * offset}px, 0, 0)`;
  };

  const onTouchEnd = (event: TouchEvent<HTMLElement>): void => {
    const gesture = gestureRef.current;
    const touch = event.changedTouches[0];

    if (!gesture?.isSideways || !touch) {
      springBack();
      return;
    }

    const dx = touch.clientX - gesture.x;
    const speed =
      Math.abs(dx) / Math.max(1, event.timeStamp - gesture.startedAt);
    const isFarEnough =
      Math.abs(dx) >= SWITCH_PX ||
      (Math.abs(dx) >= FLICK_PX && speed >= FLICK_PX_PER_MS);
    const tab = dx < 0 ? nextTab : previousTab;

    if (!isFarEnough || !tab) {
      springBack();
      return;
    }

    // It stays where the finger left it until the next tab is drawn over it.
    const leftEl = panelRef.current;
    window.setTimeout(() => {
      if (leftEl) {
        leftEl.style.transform = "";
      }
    }, LEFT_PANEL_RESET_MS);
    gestureRef.current = null;
    hapticSelection();
    onSwipe(tab);
  };

  return {
    onTouchCancel: springBack,
    onTouchEnd,
    onTouchMove,
    onTouchStart
  };
};

/** Where a newly chosen tab comes from: the side its name stands on. */
export const tabPanelEnterFrom = (
  order: readonly string[],
  from: string,
  to: string
): string => (order.indexOf(to) >= order.indexOf(from) ? "24px" : "-24px");
