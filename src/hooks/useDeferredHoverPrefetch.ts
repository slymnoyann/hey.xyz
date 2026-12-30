import { useCallback, useEffect, useRef } from "react";
import { onPressIntent } from "@/helpers/pressIntent";
import useIsMobileViewport from "@/hooks/useIsMobileViewport";

const DEFAULT_HOVER_PREFETCH_DELAY_MS = 120;

const useDeferredHoverPrefetch = (
  prefetch: () => void,
  delayMs = DEFAULT_HOVER_PREFETCH_DELAY_MS
) => {
  const isMobile = useIsMobileViewport();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefetchedRef = useRef(false);

  const cancelScheduledPrefetch = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const runPrefetch = useCallback(() => {
    if (prefetchedRef.current) {
      return;
    }

    prefetchedRef.current = true;
    prefetch();
  }, [prefetch]);

  const handlePointerEnter = useCallback(() => {
    if (isMobile) {
      return;
    }

    cancelScheduledPrefetch();
    timeoutRef.current = setTimeout(runPrefetch, delayMs);
  }, [cancelScheduledPrefetch, delayMs, isMobile, runPrefetch]);

  const handlePointerLeave = useCallback(() => {
    cancelScheduledPrefetch();
  }, [cancelScheduledPrefetch]);

  // Not through `runPrefetch`: a later press warms again, and the callers drop
  // repeats inside their own window.
  const handlePointerDown = useCallback(
    (event: { pointerType: string }) => {
      cancelScheduledPrefetch();
      onPressIntent(event, prefetch);
    },
    [cancelScheduledPrefetch, prefetch]
  );

  useEffect(() => {
    prefetchedRef.current = false;
  }, [prefetch]);

  useEffect(() => cancelScheduledPrefetch, [cancelScheduledPrefetch]);

  return {
    handlePointerDown,
    handlePointerEnter,
    handlePointerLeave
  };
};

export default useDeferredHoverPrefetch;
