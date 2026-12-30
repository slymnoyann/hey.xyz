import { useEffect, useRef, useState } from "react";

/** How long finished posts may wait for the pinned one to join them. */
export const PINNED_POST_WAIT_MS = 800;

interface UsePinnedPostGateOptions {
  /** The profile's posts are here and could be shown. */
  hasPosts: boolean;
  isPinPending: boolean;
  /** Names the list; another profile or tab starts anew. */
  listKey: string;
}

/**
 * The pinned post is read from the chain, apart from the posts. Shown first and
 * prepended later it would shove every row down, so the list waits for it, but
 * not for long: with a slow network the posts were on hand while the reader
 * looked at grey boxes, forever if the read hung. A pin that comes too late
 * stays out of this visit.
 */
const usePinnedPostGate = ({
  hasPosts,
  isPinPending,
  listKey
}: UsePinnedPostGateOptions): { isHeld: boolean; isMissed: boolean } => {
  const [missedKey, setMissedKey] = useState<string | null>(null);
  const settledKeyRef = useRef<string | null>(null);
  const isMissed = missedKey === listKey;

  if (!isPinPending && !isMissed) {
    settledKeyRef.current = listKey;
  }

  // Later refreshes keep the list on screen.
  const isHeld = isPinPending && !isMissed && settledKeyRef.current !== listKey;
  const isWaiting = isHeld && hasPosts;

  useEffect(() => {
    if (!isWaiting) {
      return;
    }

    const timer = window.setTimeout(
      () => setMissedKey(listKey),
      PINNED_POST_WAIT_MS
    );

    return () => window.clearTimeout(timer);
  }, [isWaiting, listKey]);

  return { isHeld, isMissed };
};

export default usePinnedPostGate;
