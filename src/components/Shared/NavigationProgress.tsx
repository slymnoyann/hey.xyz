import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import cn from "@/helpers/cn";
import {
  isSameDocumentLocation,
  resolveNavigationAnchor
} from "@/helpers/navigation/resolveNavigationAnchor";
import {
  routeProgressStore,
  useRouteProgressStore
} from "@/store/non-persisted/navigation/useRouteProgressStore";

const SHOW_DELAY_MS = 120;
const CREEP_DELAY_MS = 420;
const COMPLETE_HOLD_MS = 220;

const hasNavigationModifier = (event: MouseEvent): boolean =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * The old page stays mounted while the next one loads (keep-alive layers), so a
 * click needs an immediate acknowledgement that is not the content swap. The
 * bar starts on the click and completes on the first paint of the new route.
 */
const NavigationProgress = () => {
  const { pathname, search } = useLocation();
  const { startedAt } = useRouteProgressStore();
  const [isVisible, setIsVisible] = useState(false);
  const [isCreeping, setIsCreeping] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const activeNavigationRef = useRef<number | null>(null);

  useEffect(() => {
    const handleClick = (event: MouseEvent): void => {
      if (event.defaultPrevented || event.button !== 0) {
        return;
      }

      if (hasNavigationModifier(event)) {
        return;
      }

      const anchor = resolveNavigationAnchor(event.target);

      if (!anchor) {
        return;
      }

      const url = new URL(anchor.href, window.location.href);

      if (
        url.origin !== window.location.origin ||
        isSameDocumentLocation(url)
      ) {
        return;
      }

      routeProgressStore.getState().start();
    };

    // Capture: link handlers call preventDefault, which would hide the intent.
    document.addEventListener("click", handleClick, true);

    return () => document.removeEventListener("click", handleClick, true);
  }, []);

  useEffect(() => {
    if (startedAt != null) {
      activeNavigationRef.current = startedAt;
      setIsComplete(false);
      setIsCreeping(false);

      const showTimeout = setTimeout(() => {
        setIsVisible(true);
      }, SHOW_DELAY_MS);

      const creepTimeout = setTimeout(() => {
        setIsCreeping(true);
      }, CREEP_DELAY_MS);

      return () => {
        clearTimeout(showTimeout);
        clearTimeout(creepTimeout);
      };
    }

    if (activeNavigationRef.current == null) {
      return;
    }

    activeNavigationRef.current = null;
    setIsComplete(true);

    const hideTimeout = setTimeout(() => {
      setIsVisible(false);
      setIsComplete(false);
      setIsCreeping(false);
    }, COMPLETE_HOLD_MS);

    return () => clearTimeout(hideTimeout);
  }, [startedAt]);

  useEffect(() => {
    // Complete after the new route paints: one frame to commit, one to draw.
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        routeProgressStore.getState().finish();
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [pathname, search]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-rail h-0.5"
      data-route-progress=""
    >
      <div
        className={cn(
          "h-full bg-brand-600 transition-[width,opacity] duration-200 ease-standard motion-reduce:transition-none",
          !isVisible && "w-0 opacity-0",
          isVisible && !isCreeping && !isComplete && "w-1/3 opacity-100",
          isVisible && isCreeping && !isComplete && "w-2/3 opacity-100",
          isComplete && "w-full opacity-0"
        )}
      />
    </div>
  );
};

export default NavigationProgress;
