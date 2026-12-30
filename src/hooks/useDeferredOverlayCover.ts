import { useLayoutEffect, useState } from "react";

/**
 * Soft-cover keep-alive under a detail overlay: delay visibility:hidden until
 * the overlay has had a chance to paint, so sticky feed chrome does not vanish
 * a frame before the post/profile header appears.
 */
const useDeferredOverlayCover = (shouldCover: boolean): boolean => {
  const [isCoverCommitted, setIsCoverCommitted] = useState(false);

  useLayoutEffect(() => {
    if (!shouldCover) {
      setIsCoverCommitted(false);
      return;
    }

    // Single rAF + short fallback — shorter than double-rAF/100ms so home→post
    // chrome handoff stays snappy with view transitions.
    const rafId = requestAnimationFrame(() => {
      setIsCoverCommitted(true);
    });

    const timeoutId = window.setTimeout(() => {
      setIsCoverCommitted(true);
    }, 32);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
    };
  }, [shouldCover]);

  return shouldCover && isCoverCommitted;
};

export default useDeferredOverlayCover;
