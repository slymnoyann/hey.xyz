import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef
} from "react";
import { useNavigationType } from "react-router";
import {
  resumeScrollAnchoring,
  suspendScrollAnchoring
} from "@/helpers/feedHeightAnchor";
import {
  hasPendingPopFeedScrollAnchor,
  isFeedScrollWithinRestoreTolerance,
  isPopFeedScrollAnchorVisuallyRestored,
  markFeedScrollAnchorRestored,
  readPendingPopFeedScrollAnchor,
  shouldAbandonPendingPopFeedScrollAnchor
} from "@/helpers/feedScrollAnchor";
import {
  applyFeedScrollAnchor,
  applyFeedScrollTop
} from "@/helpers/feedScrollRestore";
import { ScrollAuthority } from "@/helpers/navigationScrollCoordinator";
import {
  trackBackNavigationLatency,
  trackRestoreResult
} from "@/helpers/navScrollMetrics";
import { runAfterAnimationFrames } from "@/helpers/runAfterAnimationFrames";

interface UseFeedPopScrollAnchorRestoreOptions<T extends { id: string }> {
  isActive?: boolean;
  items: readonly T[];
  loading?: boolean;
  mainColumnScrollRef: RefObject<HTMLElement | null>;
  virtuaCacheKey?: string;
}

const POP_ANCHOR_RESTORE_MAX_FRAMES = 8;
/** Never leave native anchoring off for longer than this, whatever happens. */
const ANCHORING_SUSPEND_MAX_MS = 1200;
const HIDDEN_REASON = "feed-hidden";
const RESTORE_REASON = "pop-restore";

/** One back navigation to one saved place. */
interface RestoreSession {
  /** Restored, given up on, or taken over by the reader. */
  isDone: boolean;
  /** The raw offset was written before the list first painted. */
  isOffsetWritten: boolean;
  key: string;
}

/**
 * Returns a feed to the post the reader left, on back navigation:
 *
 * 1. before paint, write the saved offset, so the top is never seen;
 * 2. for a few frames, nudge the saved post to its exact place, because rows
 *    above it are still being measured;
 * 3. stop at once when the reader scrolls.
 */
const useFeedPopScrollAnchorRestore = <T extends { id: string }>({
  isActive = true,
  items,
  loading = false,
  mainColumnScrollRef,
  virtuaCacheKey
}: UseFeedPopScrollAnchorRestoreOptions<T>): void => {
  const isPop = useNavigationType() === "POP";
  const sessionRef = useRef<RestoreSession | null>(null);
  const cancelFramesRef = useRef<(() => void) | null>(null);
  const hasItems = items.length > 0;
  const canRestore = isPop && isActive && !loading && hasItems;

  const cancelFrames = useCallback((): void => {
    cancelFramesRef.current?.();
    cancelFramesRef.current = null;
  }, []);

  /** Ends the session and hands the scroll position back to the browser. */
  const endSession = useCallback((): void => {
    if (sessionRef.current) {
      sessionRef.current.isDone = true;
    }

    if (mainColumnScrollRef.current) {
      resumeScrollAnchoring(mainColumnScrollRef.current, RESTORE_REASON);
    }
  }, [mainColumnScrollRef]);

  const completeRestore = useCallback((): void => {
    if (virtuaCacheKey) {
      markFeedScrollAnchorRestored(virtuaCacheKey);
    }

    endSession();
    trackRestoreResult({
      authority: ScrollAuthority.FEED_ANCHOR,
      context: { cacheKey: virtuaCacheKey ?? null },
      outcome: "success",
      source: "feed-anchor"
    });
    trackBackNavigationLatency("feed-anchor", "success");
  }, [endSession, virtuaCacheKey]);

  /**
   * While the feed is hidden (a post or profile over it) and while a back
   * navigation restores it, the restore code owns the scroll position: native
   * anchoring is held off for both (see suspendScrollAnchoring).
   */
  useLayoutEffect(() => {
    const colEl = mainColumnScrollRef.current;

    if (!colEl) {
      return;
    }

    if (!isActive) {
      suspendScrollAnchoring(colEl, HIDDEN_REASON);
      return;
    }

    const isRestoring =
      isPop && hasPendingPopFeedScrollAnchor(virtuaCacheKey ?? "");

    if (isRestoring) {
      suspendScrollAnchoring(colEl, RESTORE_REASON);
    }

    resumeScrollAnchoring(colEl, HIDDEN_REASON);

    if (!isRestoring) {
      return;
    }

    const timeout = window.setTimeout(() => {
      resumeScrollAnchoring(colEl, RESTORE_REASON);
    }, ANCHORING_SUSPEND_MAX_MS);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [isActive, isPop, mainColumnScrollRef, virtuaCacheKey]);

  // Step 1. Rows are still being laid out, so this write may clamp short.
  useLayoutEffect(() => {
    if (!isPop) {
      sessionRef.current = null;
      return;
    }

    const colEl = mainColumnScrollRef.current;
    const anchor =
      canRestore && virtuaCacheKey
        ? readPendingPopFeedScrollAnchor(virtuaCacheKey)
        : null;

    if (!anchor || !colEl) {
      return;
    }

    const key = `${virtuaCacheKey}:${anchor.capturedAt ?? 0}:${anchor.scrollY}:${anchor.postId ?? ""}`;

    if (sessionRef.current?.key !== key) {
      sessionRef.current = { isDone: false, isOffsetWritten: false, key };
    }

    if (sessionRef.current.isOffsetWritten || anchor.scrollY <= 0) {
      return;
    }

    sessionRef.current.isOffsetWritten = true;

    if (!isFeedScrollWithinRestoreTolerance(colEl.scrollTop, anchor.scrollY)) {
      applyFeedScrollTop(colEl, anchor.scrollY);
    }
  }, [canRestore, isPop, mainColumnScrollRef, virtuaCacheKey]);

  // Step 2.
  useEffect(() => {
    if (
      !canRestore ||
      !virtuaCacheKey ||
      sessionRef.current?.isDone !== false ||
      !hasPendingPopFeedScrollAnchor(virtuaCacheKey)
    ) {
      return;
    }

    cancelFramesRef.current = runAfterAnimationFrames(
      POP_ANCHOR_RESTORE_MAX_FRAMES,
      () =>
        sessionRef.current?.isDone === false &&
        hasPendingPopFeedScrollAnchor(virtuaCacheKey),
      () => {
        const anchor = readPendingPopFeedScrollAnchor(virtuaCacheKey);

        if (!anchor) {
          return true;
        }

        const colEl = mainColumnScrollRef.current;
        applyFeedScrollAnchor({ anchor, colEl, containerEl: colEl });

        if (!isPopFeedScrollAnchorVisuallyRestored(anchor, colEl)) {
          return false;
        }

        completeRestore();
        return true;
      },
      endSession
    );

    return cancelFrames;
  }, [
    canRestore,
    cancelFrames,
    completeRestore,
    endSession,
    mainColumnScrollRef,
    virtuaCacheKey
  ]);

  // Step 3.
  useEffect(() => {
    const colEl = mainColumnScrollRef.current;

    if (!virtuaCacheKey || !isActive || !colEl) {
      return;
    }

    const handOver = (): void => {
      if (hasPendingPopFeedScrollAnchor(virtuaCacheKey)) {
        cancelFrames();
        completeRestore();
      }
    };

    const handleScroll = (): void => {
      const anchor = readPendingPopFeedScrollAnchor(virtuaCacheKey);

      if (
        anchor &&
        shouldAbandonPendingPopFeedScrollAnchor(anchor, colEl.scrollTop)
      ) {
        handOver();
      }
    };

    const input = { capture: true, passive: true };
    colEl.addEventListener("scroll", handleScroll, { passive: true });
    colEl.addEventListener("touchstart", handOver, input);
    colEl.addEventListener("wheel", handOver, input);

    return () => {
      colEl.removeEventListener("scroll", handleScroll);
      colEl.removeEventListener("touchstart", handOver, input);
      colEl.removeEventListener("wheel", handOver, input);
    };
  }, [
    cancelFrames,
    completeRestore,
    isActive,
    mainColumnScrollRef,
    virtuaCacheKey
  ]);
};

export default useFeedPopScrollAnchorRestore;
