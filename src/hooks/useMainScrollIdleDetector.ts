import type { RefObject } from "react";
import { useCallback, useLayoutEffect, useRef } from "react";
import useMainColumnScrollRaf from "@/hooks/useMainColumnScrollRaf";
import {
  isMainScrollIdle,
  MAIN_SCROLL_IDLE_DELAY_MS,
  setMainScrollIdle
} from "@/store/non-persisted/scroll/useMainScrollIdleStore";

const EMPTY_SCROLL_REF = { current: null } as RefObject<HTMLElement | null>;
const MAIN_SCROLL_COLUMN_SCROLLING_CLASS = "is-scrolling";

const syncMainColumnScrollingClass = (
  columnEl: HTMLElement | null,
  isIdle: boolean
): void => {
  if (!columnEl) {
    return;
  }

  columnEl.classList.toggle(MAIN_SCROLL_COLUMN_SCROLLING_CLASS, !isIdle);
};

const useMainScrollIdleDetector = (
  mainColumnRef: RefObject<HTMLElement | null> | null
): void => {
  const timerRef = useRef(0);

  useLayoutEffect(() => {
    const columnEl = mainColumnRef?.current ?? null;
    const supportsScrollEnd = "onscrollend" in window;

    if (!isMainScrollIdle()) {
      setMainScrollIdle(true);
    }

    syncMainColumnScrollingClass(columnEl, true);

    const handleScrollEnd = (): void => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = 0;
      }

      if (!isMainScrollIdle()) {
        setMainScrollIdle(true);
      }

      syncMainColumnScrollingClass(columnEl, true);
    };

    if (supportsScrollEnd) {
      columnEl?.addEventListener("scrollend", handleScrollEnd, {
        passive: true
      });
      window.addEventListener("scrollend", handleScrollEnd, {
        passive: true
      });
    }

    return () => {
      if (supportsScrollEnd) {
        columnEl?.removeEventListener("scrollend", handleScrollEnd);
        window.removeEventListener("scrollend", handleScrollEnd);
      }

      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = 0;
      }

      syncMainColumnScrollingClass(columnEl, true);
    };
  }, [mainColumnRef]);

  const handleScrollSample = useCallback(
    (_scrollTop: number): void => {
      const columnEl = mainColumnRef?.current ?? null;

      if (isMainScrollIdle()) {
        setMainScrollIdle(false);
        syncMainColumnScrollingClass(columnEl, false);
      }

      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }

      // Always arm the fallback timer even when `scrollend` is supported:
      // `scrollend` clears it early on real scroll completion, while this
      // guarantees idle state never stays stuck `false` if a scroll sample
      // fires without a matching `scrollend` event.
      timerRef.current = window.setTimeout(() => {
        setMainScrollIdle(true);
        timerRef.current = 0;
        syncMainColumnScrollingClass(columnEl, true);
      }, MAIN_SCROLL_IDLE_DELAY_MS);
    },
    [mainColumnRef]
  );

  useMainColumnScrollRaf(
    mainColumnRef ?? EMPTY_SCROLL_REF,
    handleScrollSample,
    mainColumnRef != null
  );
};

export default useMainScrollIdleDetector;
