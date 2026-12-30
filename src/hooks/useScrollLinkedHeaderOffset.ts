import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import { motionMs } from "@/helpers/motion";
import { prefersReducedMotion } from "@/helpers/navigation/sharedElementMorph";
import {
  registerSlidingHeader,
  reportSlidingHeader
} from "@/helpers/scroll/slidingHeader";
import useMainColumnScrollRaf from "@/hooks/useMainColumnScrollRaf";

const TOP_SNAP_THRESHOLD_PX = 16;
const BORDER_HIDE_PROGRESS = 0.85;
/** Without `scrollend`: no scroll event for this long means it is over. */
const SCROLL_END_FALLBACK_MS = 140;

interface ScrollLinkedHeaderOffsetResult {
  headerRef: RefObject<HTMLDivElement | null>;
  /** True when hide progress crossed the border-fade threshold (or fully hidden). */
  isBorderHidden: boolean;
  isFullyHidden: boolean;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const readResizeObserverHeight = (
  entry: ResizeObserverEntry
): number | null => {
  const borderBox = entry.borderBoxSize?.[0];

  if (borderBox && typeof borderBox.blockSize === "number") {
    return borderBox.blockSize;
  }

  if (entry.contentRect.height > 0) {
    return entry.contentRect.height;
  }

  return null;
};

const applyHeaderTransform = (
  headerEl: HTMLDivElement | null,
  offsetPx: number
): void => {
  if (!headerEl) {
    return;
  }

  if (offsetPx === 0) {
    headerEl.style.transform = "";
    return;
  }

  headerEl.style.transform = `translate3d(0, ${offsetPx}px, 0)`;
};

const useScrollLinkedHeaderOffset = (
  scrollRef: RefObject<HTMLElement | null>,
  resetKey?: string,
  enabled = true
): ScrollLinkedHeaderOffsetResult => {
  const headerRef = useRef<HTMLDivElement | null>(null);
  const [isBorderHidden, setIsBorderHidden] = useState(false);
  const [isFullyHidden, setIsFullyHidden] = useState(false);
  const offsetRef = useRef(0);
  const lastScrollTopRef = useRef(0);
  const headerHeightRef = useRef(0);
  const isBorderHiddenRef = useRef(false);
  const isFullyHiddenRef = useRef(false);
  const heightRafRef = useRef(0);
  const settleRafRef = useRef(0);

  const syncHideProgressUi = useCallback((offsetPx: number): void => {
    const heightPx = headerHeightRef.current;

    if (heightPx <= 0) {
      return;
    }

    const nextHideProgress = clamp(Math.abs(offsetPx) / heightPx, 0, 1);
    const nextVisibleHeightPx = Math.max(0, heightPx + offsetPx);
    const nextIsFullyHidden = nextVisibleHeightPx <= 1;
    const nextIsBorderHidden =
      nextIsFullyHidden || nextHideProgress > BORDER_HIDE_PROGRESS;

    if (
      nextIsBorderHidden === isBorderHiddenRef.current &&
      nextIsFullyHidden === isFullyHiddenRef.current
    ) {
      return;
    }

    isBorderHiddenRef.current = nextIsBorderHidden;
    isFullyHiddenRef.current = nextIsFullyHidden;
    setIsBorderHidden(nextIsBorderHidden);
    setIsFullyHidden(nextIsFullyHidden);
  }, []);

  /** Tells the bars stuck under the header where its lower edge is. */
  const reportOffset = useCallback((): void => {
    if (scrollRef.current && headerHeightRef.current > 0) {
      reportSlidingHeader(
        scrollRef.current,
        headerHeightRef.current + offsetRef.current
      );
    }
  }, [scrollRef]);

  const applyOffset = useCallback(
    (nextOffset: number): void => {
      offsetRef.current = nextOffset;
      applyHeaderTransform(headerRef.current, nextOffset);
      syncHideProgressUi(nextOffset);
      reportOffset();
    },
    [reportOffset, syncHideProgressUi]
  );

  const stopSettling = useCallback((): void => {
    cancelAnimationFrame(settleRafRef.current);
    settleRafRef.current = 0;
  }, []);

  /** Slides the header the rest of the way, in or out. */
  const settleAt = useCallback(
    (target: number): void => {
      stopSettling();

      const from = offsetRef.current;

      if (from === target) {
        return;
      }

      if (prefersReducedMotion()) {
        applyOffset(target);
        return;
      }

      const startedAt = performance.now();
      const duration = motionMs("quick");
      const step = (now: number): void => {
        const progress = clamp((now - startedAt) / duration, 0, 1);
        applyOffset(from + (target - from) * (1 - (1 - progress) ** 3));
        settleRafRef.current =
          progress < 1 ? requestAnimationFrame(step) : settleRafRef.current;
      };
      settleRafRef.current = requestAnimationFrame(step);
    },
    [applyOffset, stopSettling]
  );

  useEffect(() => {
    if (!enabled) {
      if (heightRafRef.current) {
        cancelAnimationFrame(heightRafRef.current);
        heightRafRef.current = 0;
      }

      headerHeightRef.current = 0;
      offsetRef.current = 0;
      isBorderHiddenRef.current = false;
      isFullyHiddenRef.current = false;
      setIsBorderHidden(false);
      setIsFullyHidden(false);
      applyHeaderTransform(headerRef.current, 0);

      if (scrollRef.current) {
        reportSlidingHeader(scrollRef.current, null);
      }

      return;
    }

    const headerEl = headerRef.current;

    if (!headerEl) {
      return;
    }

    const commitHeaderHeight = (nextHeight: number): void => {
      if (nextHeight === headerHeightRef.current) {
        return;
      }

      headerHeightRef.current = nextHeight;

      if (nextHeight <= 0) {
        return;
      }

      offsetRef.current = clamp(offsetRef.current, -nextHeight, 0);
      applyHeaderTransform(headerEl, offsetRef.current);
      syncHideProgressUi(offsetRef.current);
      reportOffset();
    };

    const scheduleHeaderHeight = (nextHeight: number): void => {
      if (heightRafRef.current) {
        cancelAnimationFrame(heightRafRef.current);
      }

      heightRafRef.current = requestAnimationFrame(() => {
        heightRafRef.current = 0;
        commitHeaderHeight(nextHeight);
      });
    };

    const syncHeaderHeightFromElement = (): void => {
      scheduleHeaderHeight(headerEl.offsetHeight);
    };

    const handleResizeObserver: ResizeObserverCallback = (entries) => {
      const entry = entries[0];

      if (!entry) {
        return;
      }

      const observedHeight = readResizeObserverHeight(entry);

      if (observedHeight == null) {
        syncHeaderHeightFromElement();
        return;
      }

      scheduleHeaderHeight(observedHeight);
    };

    // The observer reports the first size itself, after the browser's own
    // layout; reading it here would force an extra layout on mount.
    if (typeof ResizeObserver === "undefined") {
      syncHeaderHeightFromElement();
    }

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(handleResizeObserver)
        : null;

    resizeObserver?.observe(headerEl);
    window.addEventListener("resize", syncHeaderHeightFromElement);

    return () => {
      if (heightRafRef.current) {
        cancelAnimationFrame(heightRafRef.current);
        heightRafRef.current = 0;
      }

      resizeObserver?.disconnect();
      window.removeEventListener("resize", syncHeaderHeightFromElement);
    };
  }, [enabled, reportOffset, resetKey, scrollRef, syncHideProgressUi]);

  useEffect(() => {
    stopSettling();

    if (!enabled) {
      offsetRef.current = 0;
      isBorderHiddenRef.current = false;
      isFullyHiddenRef.current = false;
      setIsBorderHidden(false);
      setIsFullyHidden(false);
      applyHeaderTransform(headerRef.current, 0);
      return;
    }

    offsetRef.current = 0;
    isBorderHiddenRef.current = false;
    isFullyHiddenRef.current = false;
    setIsBorderHidden(false);
    setIsFullyHidden(false);
    applyHeaderTransform(headerRef.current, 0);
    reportOffset();
    // The baseline is read in the next frame, with the browser's own layout:
    // read here, right after the transform write, it forced a full layout in
    // the middle of the mount (111 ms on a cold profile page).
    const frame = requestAnimationFrame(() => {
      lastScrollTopRef.current = scrollRef.current?.scrollTop ?? 0;
    });

    return () => cancelAnimationFrame(frame);
  }, [enabled, reportOffset, resetKey, scrollRef, stopSettling]);

  useEffect(() => {
    const scrollEl = scrollRef.current;

    if (!enabled || !scrollEl) {
      return;
    }

    return registerSlidingHeader(scrollEl, () => {
      stopSettling();
      lastScrollTopRef.current = scrollEl.scrollTop;
    });
  }, [enabled, scrollRef, stopSettling]);

  useEffect(() => stopSettling, [stopSettling]);

  // A scroll that ends half way through the header takes it to the nearer end.
  useEffect(() => {
    const scrollEl = scrollRef.current;

    if (!enabled || !scrollEl) {
      return;
    }

    const settle = (): void => {
      const height = headerHeightRef.current;
      const offset = offsetRef.current;

      if (offset < 0 && offset > -height) {
        settleAt(
          offset > -height / 2 || scrollEl.scrollTop < height ? 0 : -height
        );
      }
    };

    if ("onscrollend" in window) {
      scrollEl.addEventListener("scrollend", settle);
      return () => scrollEl.removeEventListener("scrollend", settle);
    }

    let timer = 0;
    const waitForEnd = (): void => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, SCROLL_END_FALLBACK_MS);
    };
    scrollEl.addEventListener("scroll", waitForEnd, { passive: true });

    return () => {
      window.clearTimeout(timer);
      scrollEl.removeEventListener("scroll", waitForEnd);
    };
  }, [enabled, scrollRef, settleAt]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }

    const viewport = window.visualViewport;

    if (!viewport) {
      return;
    }

    let lastHeight = viewport.height;

    const handleViewportChange = (): void => {
      const nextHeight = viewport.height;
      const chromeAppearing = nextHeight < lastHeight - 1;
      lastHeight = nextHeight;

      const scrollTop = scrollRef.current?.scrollTop ?? 0;

      if (chromeAppearing || scrollTop <= TOP_SNAP_THRESHOLD_PX) {
        settleAt(0);
      }
    };

    viewport.addEventListener("resize", handleViewportChange);
    viewport.addEventListener("scroll", handleViewportChange);

    return () => {
      viewport.removeEventListener("resize", handleViewportChange);
      viewport.removeEventListener("scroll", handleViewportChange);
    };
  }, [enabled, scrollRef, settleAt]);

  const handleScrollOffset = useCallback(
    (currentScrollTop: number): void => {
      const delta = currentScrollTop - lastScrollTopRef.current;
      lastScrollTopRef.current = currentScrollTop;

      if (delta === 0) {
        return;
      }

      stopSettling();
      // The header moves with the finger both ways. Near the top of the page
      // it is never further away than the page has scrolled, or a blank strip
      // would stand where it belongs.
      const next = Math.max(
        clamp(offsetRef.current - delta, -headerHeightRef.current, 0),
        Math.min(0, -currentScrollTop)
      );

      if (next !== offsetRef.current) {
        applyOffset(next);
      }
    },
    [applyOffset, stopSettling]
  );

  useMainColumnScrollRaf(scrollRef, handleScrollOffset, enabled);

  return { headerRef, isBorderHidden, isFullyHidden };
};

export default useScrollLinkedHeaderOffset;
