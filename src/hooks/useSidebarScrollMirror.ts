import { type RefObject, useEffect } from "react";

/** Keep in sync with `PAGE_SIDEBAR_CLASS`, which hides the rail below this width. */
const SIDEBAR_VISIBLE_QUERY = "(min-width: 1108px)";

const getMaxScrollTop = (clip: HTMLElement): number =>
  Math.max(0, clip.scrollHeight - clip.clientHeight);

/**
 * Mirrors the main column's scroll offset onto the sidebar clip. The rail is
 * `display: none` below 1108px, so nothing is attached there: every touch
 * scroll frame on mobile would otherwise run a handler and a scroll write for an
 * element that is not painted.
 */
export const useSidebarScrollMirror = (
  feedScrollRef: RefObject<HTMLElement | null> | null,
  clipRef: RefObject<HTMLElement | null> | undefined,
  _contentRef?: RefObject<HTMLElement | null> | undefined
): void => {
  useEffect(() => {
    if (!clipRef || typeof window === "undefined") {
      return;
    }

    const mediaQuery = window.matchMedia(SIDEBAR_VISIBLE_QUERY);
    let detach: (() => void) | null = null;

    const attach = (): (() => void) | null => {
      const feed = feedScrollRef?.current;
      const clip = clipRef.current;

      if (!feed || !clip) {
        return null;
      }

      let frameId = 0;
      let lastFeedScrollTop = feed.scrollTop;

      const syncSidebarFromFeed = (): void => {
        frameId = 0;

        const feedEl = feedScrollRef?.current;
        const clipEl = clipRef.current;

        if (!feedEl || !clipEl) {
          return;
        }

        const currentFeedScrollTop = feedEl.scrollTop;
        const delta = currentFeedScrollTop - lastFeedScrollTop;
        lastFeedScrollTop = currentFeedScrollTop;

        if (delta === 0) {
          return;
        }

        const maxScrollTop = getMaxScrollTop(clipEl);
        const nextScrollTop = Math.max(
          0,
          Math.min(maxScrollTop, clipEl.scrollTop + delta)
        );

        if (clipEl.scrollTop === nextScrollTop) {
          return;
        }

        clipEl.scrollTop = nextScrollTop;
      };

      const clampSidebarOnResize = (): void => {
        const clipEl = clipRef.current;

        if (!clipEl) {
          return;
        }

        const maxScrollTop = getMaxScrollTop(clipEl);

        if (clipEl.scrollTop > maxScrollTop) {
          clipEl.scrollTop = maxScrollTop;
        }
      };

      // Touch scrolling emits several events per frame; collapse them into one
      // write so the rail is not laid out repeatedly inside a single frame.
      const handleScroll = (): void => {
        if (frameId !== 0) {
          return;
        }

        frameId = window.requestAnimationFrame(syncSidebarFromFeed);
      };

      clip.scrollTop = Math.min(feed.scrollTop, getMaxScrollTop(clip));

      feed.addEventListener("scroll", handleScroll, { passive: true });

      const resizeObserver = new ResizeObserver(clampSidebarOnResize);

      resizeObserver.observe(feed);
      resizeObserver.observe(clip);

      return () => {
        if (frameId !== 0) {
          window.cancelAnimationFrame(frameId);
        }

        feed.removeEventListener("scroll", handleScroll);
        resizeObserver.disconnect();
      };
    };

    const syncAttachment = (): void => {
      detach?.();
      detach = null;

      if (mediaQuery.matches) {
        detach = attach();
      }
    };

    syncAttachment();
    mediaQuery.addEventListener("change", syncAttachment);

    return () => {
      mediaQuery.removeEventListener("change", syncAttachment);
      detach?.();
    };
  }, [clipRef, feedScrollRef]);
};
