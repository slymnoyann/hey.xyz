import { type RefObject, useEffect } from "react";

const RESTORE_GUARD_MS = 150;

/**
 * Sticky controls inside `main-scroll-column` can make the browser scroll the
 * column to the control's layout position on focus/typing. Capture scrollTop
 * before focus/edit and briefly restore it afterward, without locking scroll.
 */
export const usePreserveScrollOnNestedFocus = (
  scrollRef: RefObject<HTMLElement | null> | null,
  focusRootRef: RefObject<HTMLElement | null>
): void => {
  useEffect(() => {
    if (!scrollRef) {
      return;
    }

    const focusRoot = focusRootRef.current;

    if (!focusRoot) {
      return;
    }

    let pendingScrollTop: number | null = null;
    let guardUntil = 0;
    let restoreRaf = 0;
    let scrollEl: HTMLElement | null = null;

    const restoreScrollTop = (scrollTop: number): void => {
      const el = scrollRef.current;

      if (!el) {
        return;
      }

      if (el.scrollTop !== scrollTop) {
        el.scrollTop = scrollTop;
      }
    };

    const scheduleRestore = (scrollTop: number): void => {
      pendingScrollTop = scrollTop;
      guardUntil = performance.now() + RESTORE_GUARD_MS;
      cancelAnimationFrame(restoreRaf);
      restoreScrollTop(scrollTop);
      restoreRaf = requestAnimationFrame(() => {
        restoreScrollTop(scrollTop);
        restoreRaf = requestAnimationFrame(() => {
          restoreScrollTop(scrollTop);
        });
      });
    };

    const handleScroll = (): void => {
      if (pendingScrollTop === null || performance.now() > guardUntil) {
        return;
      }

      restoreScrollTop(pendingScrollTop);
    };

    const attachScrollListener = (): void => {
      const nextScrollEl = scrollRef.current;

      if (!nextScrollEl || nextScrollEl === scrollEl) {
        return;
      }

      scrollEl?.removeEventListener("scroll", handleScroll);
      scrollEl = nextScrollEl;
      scrollEl.addEventListener("scroll", handleScroll, { passive: true });
    };

    const readScrollTop = (): number | null => {
      attachScrollListener();
      return scrollEl ? scrollEl.scrollTop : null;
    };

    // Pointer/touch lands before focus; capture scrollTop before the browser
    // scrolls the sticky input's layout position into view.
    const handlePointerDown = (): void => {
      pendingScrollTop = readScrollTop();
    };

    const handleFocusIn = (): void => {
      const scrollTop = pendingScrollTop ?? readScrollTop();

      if (scrollTop === null) {
        return;
      }

      scheduleRestore(scrollTop);
    };

    const handleEdit = (): void => {
      const scrollTop = readScrollTop();

      if (scrollTop === null) {
        return;
      }

      scheduleRestore(scrollTop);
    };

    // User is scrolling on purpose — stop fighting immediately.
    const handleUserScrollIntent = (): void => {
      pendingScrollTop = null;
      guardUntil = 0;
      cancelAnimationFrame(restoreRaf);
    };

    focusRoot.addEventListener("pointerdown", handlePointerDown);
    focusRoot.addEventListener("focusin", handleFocusIn);
    focusRoot.addEventListener("beforeinput", handleEdit);
    focusRoot.addEventListener("keydown", handleEdit);
    attachScrollListener();

    const attachRaf = requestAnimationFrame(attachScrollListener);

    const handleWheel = (): void => {
      handleUserScrollIntent();
    };

    const handleTouchMove = (): void => {
      handleUserScrollIntent();
    };

    // Listen on the document so wheel over the feed clears the guard even
    // while the search input remains focused.
    document.addEventListener("wheel", handleWheel, {
      capture: true,
      passive: true
    });
    document.addEventListener("touchmove", handleTouchMove, {
      capture: true,
      passive: true
    });

    return () => {
      cancelAnimationFrame(attachRaf);
      cancelAnimationFrame(restoreRaf);
      focusRoot.removeEventListener("pointerdown", handlePointerDown);
      focusRoot.removeEventListener("focusin", handleFocusIn);
      focusRoot.removeEventListener("beforeinput", handleEdit);
      focusRoot.removeEventListener("keydown", handleEdit);
      scrollEl?.removeEventListener("scroll", handleScroll);
      document.removeEventListener("wheel", handleWheel, { capture: true });
      document.removeEventListener("touchmove", handleTouchMove, {
        capture: true
      });
    };
  }, [focusRootRef, scrollRef]);
};
