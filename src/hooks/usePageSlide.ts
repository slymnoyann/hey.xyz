import { type RefObject, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router";
import {
  nudgePageIn,
  setPageStage,
  settlePageSlide,
  slidePageIn,
  takeInAppBack
} from "@/helpers/navigation/pageSlide";

interface UsePageSlideOptions {
  /** Which page lies over the feed, if any. */
  overlayPort: string | null;
  overlayRef: RefObject<HTMLElement | null>;
  underRef: RefObject<HTMLElement | null>;
}

/**
 * On a phone a post, a profile or a community comes in over the feed from the
 * right, and the back button sends it out the same way (`slidePageOut`). The
 * browser's own back does not wait for us: it has its own movement.
 */
const usePageSlide = ({
  overlayPort,
  overlayRef,
  underRef
}: UsePageSlideOptions): void => {
  const { key } = useLocation();
  const navigationType = useNavigationType();
  const shownRef = useRef({ key, overlayPort });

  useLayoutEffect(() => {
    const shown = shownRef.current;
    shownRef.current = { key, overlayPort };

    const overlayEl = overlayRef.current;
    const underEl = underRef.current;
    const wentBack = shown.key !== key && takeInAppBack();

    if (!overlayPort || !overlayEl || !underEl) {
      settlePageSlide();
      setPageStage(null);
      return;
    }

    setPageStage({ overlayEl, underEl });

    // The first page of a visit is simply there.
    if (shown.key === key) {
      return;
    }

    if (shown.overlayPort) {
      settlePageSlide();

      if (navigationType === "PUSH" || wentBack) {
        nudgePageIn(overlayEl.firstElementChild as HTMLElement, wentBack);
      }

      return;
    }

    if (navigationType === "PUSH") {
      slidePageIn({ overlayEl, underEl });
    }
  }, [key, navigationType, overlayPort, overlayRef, underRef]);
};

export default usePageSlide;
