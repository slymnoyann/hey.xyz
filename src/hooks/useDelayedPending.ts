import { useEffect, useState } from "react";

/**
 * Skeleton visibility has a delay budget: a load that resolves inside
 * `delayMs` paints content directly, a slower one paints the skeleton. Showing
 * the shimmer on every mount made fast cache hits flash.
 */
export const PENDING_SKELETON_DELAY_MS = 300;

interface DelayedPendingOptions {
  /**
   * Show the skeleton at once when the component mounts already pending.
   * Callers that render `null` during the delay have no outgoing content to
   * keep on screen: on a direct page load the boot splash / route fallback
   * skeleton unmounts, the column goes blank for `delayMs`, and then a second
   * skeleton appears (skeleton → blank → skeleton → content). A fast cache hit
   * is not pending on mount, so it still paints content without a flash.
   */
  immediateOnMount?: boolean;
}

const useDelayedPending = (
  isPending: boolean,
  delayMs = PENDING_SKELETON_DELAY_MS,
  { immediateOnMount = false }: DelayedPendingOptions = {}
): boolean => {
  const [isVisible, setIsVisible] = useState(
    () => immediateOnMount && isPending
  );

  useEffect(() => {
    if (!isPending) {
      setIsVisible(false);
      return;
    }

    const timeout = setTimeout(() => setIsVisible(true), delayMs);

    return () => clearTimeout(timeout);
  }, [delayMs, isPending]);

  return isPending && isVisible;
};

export default useDelayedPending;
