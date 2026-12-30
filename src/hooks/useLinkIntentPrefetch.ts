import { useEffect } from "react";
import { resolveNavigationAnchor } from "@/helpers/navigation/resolveNavigationAnchor";
import { prefetchRouteDataForPath } from "@/helpers/navigation/routeDataPrefetch";
import {
  COMPOSER_PREFETCH_SELECTOR,
  prefetchComposer
} from "@/helpers/prefetchComposer";
import { preloadRouteChunkForPath } from "@/helpers/preloadRouteChunkForPath";
import { onPressIntent } from "@/helpers/pressIntent";

/**
 * The first segment of every rail link is a lazy route chunk. Warming it while
 * the pointer travels to the target is free of staleness risk: code does not
 * age, only data does. Data-backed routes also start their first-page read
 * here, so the request overlaps the chunk download instead of queueing behind
 * it. Touch has no hover, so a press starts it, once that press has painted
 * and has not turned into a swipe (`onPressIntent`).
 *
 * Composer entry points (`data-prefetch-composer`) get the same treatment for
 * the composer chunk, plus keyboard focus.
 */
const useLinkIntentPrefetch = (): void => {
  useEffect(() => {
    let lastHref = "";

    const warmComposer = (target: EventTarget | null): void => {
      if (
        target instanceof Element &&
        target.closest(COMPOSER_PREFETCH_SELECTOR)
      ) {
        prefetchComposer();
      }
    };

    const warm = (target: EventTarget | null): void => {
      warmComposer(target);

      const anchor = resolveNavigationAnchor(target);

      if (!anchor) {
        return;
      }

      const href = anchor.getAttribute("href");

      if (!href || href === lastHref) {
        return;
      }

      lastHref = href;
      preloadRouteChunkForPath(href);
      prefetchRouteDataForPath(href);
    };

    const handlePointerOver = (event: PointerEvent): void => {
      if (event.pointerType !== "mouse") {
        return;
      }

      warm(event.target);
    };

    const handlePointerDown = (event: PointerEvent): void => {
      const { target } = event;
      onPressIntent(event, () => warm(target));
    };

    const handleFocusIn = (event: FocusEvent): void => {
      warmComposer(event.target);
    };

    document.addEventListener("pointerover", handlePointerOver, {
      passive: true
    });
    document.addEventListener("pointerdown", handlePointerDown, {
      passive: true
    });
    document.addEventListener("focusin", handleFocusIn);

    return () => {
      document.removeEventListener("pointerover", handlePointerOver);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, []);
};

export default useLinkIntentPrefetch;
