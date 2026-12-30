import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { useCallback, useEffect, useRef } from "react";
import {
  isRightOverFeed,
  PAGE_SLIDE_EASING,
  PAGE_SLIDE_SHADOW,
  showUnderPage,
  underPageTransform
} from "@/helpers/navigation/pageSlide";
import {
  INTERACTIVE_POP_COMMIT_RATIO,
  INTERACTIVE_POP_EDGE_PX,
  INTERACTIVE_POP_FLICK_VELOCITY_PX_MS,
  isCompactNavigationViewport,
  prefersReducedMotion
} from "@/helpers/navigation/sharedElementMorph";

interface UseInteractivePopGestureOptions {
  enabled: boolean;
  onPop: () => void;
  overlayRef: RefObject<HTMLDivElement | null>;
  underRef: RefObject<HTMLElement | null>;
}

interface UseInteractivePopGestureResult {
  edgeHandlers: {
    onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void;
    onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
    onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
    onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
  };
}

const SPRING_MS = 160;
const COMMIT_MS = 110;

const clearOverlayTransform = (el: HTMLElement | null): void => {
  if (!el) {
    return;
  }

  el.style.boxShadow = "";
  el.style.transform = "";
  el.style.transition = "";
  el.style.willChange = "";
};

const useInteractivePopGesture = ({
  enabled,
  onPop,
  overlayRef,
  underRef
}: UseInteractivePopGestureOptions): UseInteractivePopGestureResult => {
  /** Shows the feed under the finger, where the feed is what comes next. */
  const setActive = useCallback(
    (isActive: boolean) => {
      if (underRef.current) {
        showUnderPage(underRef.current, isActive && isRightOverFeed());
      }
    },
    [underRef]
  );
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const startTimeRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const offsetRef = useRef(0);
  const lockedRef = useRef(false);
  const isCommittingRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const clearPendingTimeout = useCallback(() => {
    if (timeoutRef.current != null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  /** Both pages at once: the upper one `offset` to the right. */
  const place = useCallback(
    (offset: number, transitionMs = 0): void => {
      const layers = [
        [overlayRef.current, `translate3d(${offset}px, 0, 0)`],
        [
          isRightOverFeed() ? underRef.current : null,
          underPageTransform(offset / window.innerWidth)
        ]
      ] as const;

      for (const [el, transform] of layers) {
        if (el) {
          el.style.willChange = "transform";
          el.style.transition = transitionMs
            ? `transform ${transitionMs}ms ${PAGE_SLIDE_EASING}`
            : "none";
          el.style.transform = transform;
        }
      }

      if (overlayRef.current) {
        overlayRef.current.style.boxShadow = PAGE_SLIDE_SHADOW;
      }
    },
    [overlayRef, underRef]
  );

  const reset = useCallback(() => {
    clearPendingTimeout();
    offsetRef.current = 0;
    lockedRef.current = false;
    isCommittingRef.current = false;
    pointerIdRef.current = null;
    clearOverlayTransform(overlayRef.current);
    clearOverlayTransform(underRef.current);
    setActive(false);
  }, [clearPendingTimeout, overlayRef, setActive, underRef]);

  useEffect(() => {
    if (!enabled) {
      reset();
    }
  }, [enabled, reset]);

  useEffect(() => () => clearPendingTimeout(), [clearPendingTimeout]);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (
        !enabled ||
        isCommittingRef.current ||
        event.button !== 0 ||
        prefersReducedMotion() ||
        !isCompactNavigationViewport()
      ) {
        return;
      }

      if (event.clientX > INTERACTIVE_POP_EDGE_PX) {
        return;
      }

      const target = event.target;
      if (
        target instanceof Element &&
        (target.closest("[data-suppress-home-feed-swipe]") ||
          target.closest("a, button, input, textarea, select, [role='button']"))
      ) {
        return;
      }

      clearPendingTimeout();
      pointerIdRef.current = event.pointerId;
      startXRef.current = event.clientX;
      startYRef.current = event.clientY;
      startTimeRef.current = event.timeStamp;
      lastXRef.current = event.clientX;
      lastTimeRef.current = event.timeStamp;
      offsetRef.current = 0;
      lockedRef.current = false;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [clearPendingTimeout, enabled]
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (
        !enabled ||
        pointerIdRef.current !== event.pointerId ||
        isCommittingRef.current
      ) {
        return;
      }

      const dx = event.clientX - startXRef.current;
      const dy = event.clientY - startYRef.current;

      if (!lockedRef.current) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          pointerIdRef.current = null;
          return;
        }

        if (dx < 8) {
          return;
        }

        lockedRef.current = true;
        setActive(true);
      }

      event.preventDefault();
      const next = Math.max(0, Math.min(window.innerWidth, dx));
      offsetRef.current = next;
      lastXRef.current = event.clientX;
      lastTimeRef.current = event.timeStamp;

      // Written to the elements, so dragging never re-renders `<Layout />`.
      place(next);
    },
    [enabled, place, setActive]
  );

  const finishGesture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (pointerIdRef.current !== event.pointerId) {
        return;
      }

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      if (!lockedRef.current) {
        reset();
        return;
      }

      const elapsed = Math.max(1, event.timeStamp - lastTimeRef.current);
      const velocity =
        (event.clientX - lastXRef.current) / elapsed ||
        offsetRef.current / Math.max(1, event.timeStamp - startTimeRef.current);
      const shouldCommit =
        offsetRef.current >= window.innerWidth * INTERACTIVE_POP_COMMIT_RATIO ||
        velocity >= INTERACTIVE_POP_FLICK_VELOCITY_PX_MS;

      if (shouldCommit) {
        isCommittingRef.current = true;
        place(window.innerWidth, COMMIT_MS);
        timeoutRef.current = window.setTimeout(() => {
          onPop();
          reset();
        }, COMMIT_MS);
        return;
      }

      offsetRef.current = 0;
      lockedRef.current = false;
      pointerIdRef.current = null;
      place(0, SPRING_MS);
      timeoutRef.current = window.setTimeout(() => {
        clearOverlayTransform(overlayRef.current);
        clearOverlayTransform(underRef.current);
        setActive(false);
      }, SPRING_MS);
    },
    [onPop, overlayRef, place, reset, setActive, underRef]
  );

  return {
    edgeHandlers: {
      onPointerCancel: finishGesture,
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: finishGesture
    }
  };
};

export default useInteractivePopGesture;
