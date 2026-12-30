import { type RefObject, useLayoutEffect, useRef } from "react";
import { motionMs } from "@/helpers/motion";
import { PAGE_SLIDE_EASING } from "@/helpers/navigation/pageSlide";
import { prefersReducedMotion } from "@/helpers/navigation/sharedElementMorph";
import { tabPanelEnterFrom } from "@/hooks/useTabSwipe";

/**
 * A tab's content comes in from the side its name stands on, for lists that keep
 * one panel and change what is in it. Panels of their own use the CSS recipe
 * `motion-tab-panel-in`, which moves the same way.
 */
export const useTabPanelEntrance = (
  panelRef: RefObject<HTMLElement | null>,
  order: readonly string[],
  tab: string
): void => {
  const shownRef = useRef(tab);

  useLayoutEffect(() => {
    const from = shownRef.current;
    const panel = panelRef.current;
    shownRef.current = tab;

    if (from === tab || !panel) {
      return;
    }

    // Where the finger left it, if it was swiped here.
    panel.style.transform = "";

    if (prefersReducedMotion()) {
      return;
    }

    panel.animate(
      [
        {
          opacity: 0.4,
          transform: `translate3d(${tabPanelEnterFrom(order, from, tab)}, 0, 0)`
        },
        { opacity: 1, transform: "none" }
      ],
      { duration: motionMs("base"), easing: PAGE_SLIDE_EASING }
    );
  }, [order, panelRef, tab]);
};
