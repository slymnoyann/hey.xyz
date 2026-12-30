import { useLayoutEffect } from "react";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import { isRestoringScroll } from "@/helpers/scroll/restoreScrollPosition";

interface MainColumnScrollLockOptions {
  /** When true, keep scroll unlocked even if `locked` is true. */
  hasContent?: boolean;
  /**
   * Scroll position to clamp while locked. Defaults to the reader's current
   * offset so engaging the lock freezes the column in place instead of
   * yanking it back to the top.
   */
  pinScrollTop?: number;
}

const SCROLL_KEYS = new Set([
  " ",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  "ArrowUp",
  "ArrowDown"
]);

const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;

  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }

  return target.isContentEditable;
};

const useMainColumnScrollLock = (
  enabled: boolean,
  locked: boolean,
  options?: MainColumnScrollLockOptions
): void => {
  const scrollContainerRef = useActiveScrollContainerRef();
  const hasContent = options?.hasContent ?? false;
  const pinScrollTop = options?.pinScrollTop;
  const effectiveLocked = locked && !hasContent;

  useLayoutEffect(() => {
    const colEl = scrollContainerRef?.current;

    if (!colEl || !enabled || !effectiveLocked) {
      return;
    }

    // Freeze wherever the reader already is. The lock exists to stop drift
    // while content loads, not to move the column — pinning to 0 teleported a
    // scrolled reader to the head of the page. Callers that genuinely want a
    // hard top anchor (cold boot) pass `pinScrollTop` explicitly.
    let pinnedScrollTop = pinScrollTop ?? colEl.scrollTop;

    const clampScrollTop = () => {
      // Going back, the column is put where the reader left it while the page
      // still loads. Holding on to the top here threw that away.
      if (pinScrollTop === undefined && isRestoringScroll(colEl)) {
        pinnedScrollTop = colEl.scrollTop;
        return;
      }

      if (colEl.scrollTop !== pinnedScrollTop) {
        colEl.scrollTop = pinnedScrollTop;
      }
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
    };

    const handleTouchMove = (event: TouchEvent) => {
      event.preventDefault();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!SCROLL_KEYS.has(event.key) || isEditableTarget(event.target)) {
        return;
      }

      const target = event.target;

      if (!(target instanceof Node) || !colEl.contains(target)) {
        return;
      }

      event.preventDefault();
    };

    colEl.scrollTop = pinnedScrollTop;

    const previousOverflow = colEl.style.overflow;
    const previousTouchAction = colEl.style.touchAction;
    const previousOverscrollBehavior = colEl.style.overscrollBehavior;

    colEl.style.overflow = "hidden";
    colEl.style.touchAction = "none";
    colEl.style.overscrollBehavior = "none";

    colEl.addEventListener("scroll", clampScrollTop, { passive: true });
    colEl.addEventListener("wheel", handleWheel, {
      capture: true,
      passive: false
    });
    colEl.addEventListener("touchmove", handleTouchMove, {
      capture: true,
      passive: false
    });
    colEl.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      colEl.removeEventListener("scroll", clampScrollTop);
      colEl.removeEventListener("wheel", handleWheel, { capture: true });
      colEl.removeEventListener("touchmove", handleTouchMove, {
        capture: true
      });
      colEl.removeEventListener("keydown", handleKeyDown, { capture: true });

      colEl.style.overflow = previousOverflow;
      colEl.style.touchAction = previousTouchAction;
      colEl.style.overscrollBehavior = previousOverscrollBehavior;
    };
  }, [effectiveLocked, enabled, pinScrollTop, scrollContainerRef]);
};

export default useMainColumnScrollLock;
