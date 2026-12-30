import { useLayoutEffect, useRef } from "react";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";

const restoreScrollTop = (el: HTMLElement, top: number): void => {
  if (el.scrollTop !== top) {
    el.scrollTop = top;
  }
};

/**
 * Freeze the feed/detail scroller at its current offset while a portal dialog
 * is open. No scroll listeners — overflow is hidden only while `frozen`.
 */
const useFreezeBackgroundScroll = (frozen: boolean): void => {
  const scrollContainerRef = useActiveScrollContainerRef();
  const restoreRafRef = useRef(0);

  useLayoutEffect(() => {
    if (!frozen) {
      return;
    }

    const el = scrollContainerRef?.current;

    if (!el) {
      return;
    }

    cancelAnimationFrame(restoreRafRef.current);

    const top = el.scrollTop;
    const previousOverflow = el.style.overflow;
    const previousTouchAction = el.style.touchAction;
    const previousOverscrollBehavior = el.style.overscrollBehavior;

    el.style.overflow = "hidden";
    el.style.touchAction = "none";
    el.style.overscrollBehavior = "none";
    restoreScrollTop(el, top);

    return () => {
      el.style.overflow = previousOverflow;
      el.style.touchAction = previousTouchAction;
      el.style.overscrollBehavior = previousOverscrollBehavior;
      restoreScrollTop(el, top);

      restoreRafRef.current = requestAnimationFrame(() => {
        restoreScrollTop(el, top);
        restoreRafRef.current = requestAnimationFrame(() => {
          restoreScrollTop(el, top);
        });
      });
    };
  }, [frozen, scrollContainerRef]);
};

export default useFreezeBackgroundScroll;
