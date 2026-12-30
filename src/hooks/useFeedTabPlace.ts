import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import {
  forgetFeedTabPlace,
  holdFeedTabStill,
  markFeedTabSwitched,
  measureFeedTabStart,
  moveFeedColumn,
  readFeedTabPlace,
  rememberFeedTabPlace,
  returnToFeedTabPlace
} from "@/helpers/navigation/feedTabPlace";
import useMainColumnScrollRaf from "@/hooks/useMainColumnScrollRaf";

interface UseFeedTabPlaceOptions {
  /** The shown list's key, if it has one. */
  cacheKey: string | null;
  panelKey: string;
  panelRef: RefObject<HTMLElement | null>;
  scrollRef: RefObject<HTMLElement | null> | null;
  /**
   * Calls back when another tab is chosen, before React draws it: the tab
   * being left has to be still on screen. Keep the function's identity.
   */
  subscribeToSwitch: (onSwitch: () => void) => () => void;
}

/**
 * Every feed tab keeps its own place for the visit. Going back to a tab shows
 * the post the reader left there; a tab opened for the first time starts with
 * its first post right under the tab bar.
 *
 * The tabs share one scrolling column. Left alone, the browser cut the old
 * offset down to whatever the new tab's skeleton allowed: the first post began
 * at a different height every time, under half a composer.
 */
const useFeedTabPlace = ({
  cacheKey,
  panelKey,
  panelRef,
  scrollRef,
  subscribeToSwitch
}: UseFeedTabPlaceOptions): void => {
  const shownRef = useRef({ cacheKey, panelKey });
  const leftAtRef = useRef(0);
  const stopReturningRef = useRef<(() => void) | null>(null);
  const noScrollRef = useRef<HTMLElement | null>(null);

  // The last offset the reader saw. Read after the change it would be the one
  // the browser already cut to the new, shorter list (a search, for one).
  useMainColumnScrollRaf(scrollRef ?? noScrollRef, (scrollTop) => {
    leftAtRef.current = scrollTop;
  });

  useEffect(
    () =>
      subscribeToSwitch(() => {
        markFeedTabSwitched();

        const colEl = scrollRef?.current;
        const panelEl = panelRef.current;

        if (!colEl || !panelEl) {
          return;
        }

        leftAtRef.current = colEl.scrollTop;

        // Left again before its list came: the place it had still stands.
        if (shownRef.current.cacheKey && !stopReturningRef.current) {
          rememberFeedTabPlace(shownRef.current.cacheKey, { colEl, panelEl });
        }
      }),
    [panelRef, scrollRef, subscribeToSwitch]
  );

  useLayoutEffect(() => {
    const hasChanged = shownRef.current.panelKey !== panelKey;
    shownRef.current = { cacheKey, panelKey };

    const colEl = scrollRef?.current;
    const panelEl = panelRef.current;

    if (!hasChanged || !colEl || !panelEl) {
      return;
    }

    const place = cacheKey ? readFeedTabPlace(cacheKey) : null;
    const letGo = holdFeedTabStill(colEl);

    if (leftAtRef.current > 0 || place) {
      // Enough room to stand at the tab's start, however short its list is.
      panelEl.style.minHeight = "100dvh";
      moveFeedColumn(
        colEl,
        Math.min(leftAtRef.current, measureFeedTabStart({ colEl, panelEl }))
      );
    }

    if (!cacheKey || !place) {
      return letGo;
    }

    const stopReturning = returnToFeedTabPlace(
      { colEl, panelEl },
      place,
      () => {
        stopReturningRef.current = null;
        forgetFeedTabPlace(cacheKey);
      }
    );
    stopReturningRef.current = stopReturning;

    return () => {
      letGo();
      stopReturning();
      stopReturningRef.current = null;
    };
  }, [cacheKey, panelKey, panelRef, scrollRef]);
};

export default useFeedTabPlace;
