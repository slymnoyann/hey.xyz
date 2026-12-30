import { type ReactNode, useEffect, useState } from "react";
import cn from "@/helpers/cn";
import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { pageGuestInviteStore } from "@/store/non-persisted/guest/usePageGuestInviteStore";

/** Less than this is the browser's own bar coming and going. */
const KEYBOARD_MIN_PX = 80;

/** How much of the page the keyboard covers, or null while it is away. */
const useKeyboardHeight = (): number | null => {
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const phone = window.matchMedia(MOBILE_MAX_WIDTH_QUERY);
    const viewport = window.visualViewport;

    const update = () => {
      const covered =
        phone.matches && viewport
          ? window.innerHeight - viewport.height - viewport.offsetTop
          : 0;

      setHeight(covered > KEYBOARD_MIN_PX ? covered : null);
    };

    update();
    phone.addEventListener("change", update);
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);

    return () => {
      phone.removeEventListener("change", update);
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
    };
  }, []);

  return height;
};

/**
 * The page's one action. On a phone it stands above the tab bar, or above the
 * keyboard, on every screen of a transfer: the thumb never has to look for it.
 */
const BridgeDock = ({ children }: { children: ReactNode }) => {
  const keyboardHeight = useKeyboardHeight();

  // The guest bar of a phone sits in the same place and would cover it.
  useEffect(() => {
    pageGuestInviteStore.getState().claimDockedAction();

    return () => pageGuestInviteStore.getState().releaseDockedAction();
  }, []);

  return (
    <div
      className={cn(
        "mt-4 flex gap-2.5 max-md:fixed max-md:inset-x-0 max-md:z-sticky max-md:border-border-default max-md:border-t max-md:bg-surface-canvas max-md:px-4 max-md:py-3",
        // Flush on the bottom nav (its full height, as in layoutShell):
        // 3.5rem left a 3px slit the network list scrolled through.
        keyboardHeight === null &&
          "max-md:bottom-[calc(2.75rem+0.5625rem+env(safe-area-inset-bottom,0px))]"
      )}
      style={keyboardHeight === null ? undefined : { bottom: keyboardHeight }}
    >
      {children}
    </div>
  );
};

export default BridgeDock;
