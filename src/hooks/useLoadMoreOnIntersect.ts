import { useCallback, useEffect, useRef } from "react";
import { useIntersectionObserver } from "@/hooks/browserHooks";

interface UseLoadMoreOnIntersectOptions {
  disabled?: boolean;
  root?: HTMLElement | null;
  rootMargin?: string;
}

/**
 * Pages that keep landing without moving the sentinel out of range (filtered
 * or empty pages) chain at most this many loads before waiting for the reader.
 */
const MAX_CHAINED_LOADS = 6;

/** Bottom inset of a CSS rootMargin ("800px", "0px 0px 800px"), in px. */
export const parseRootMarginBottomPx = (rootMargin: string): number => {
  const parts = rootMargin.trim().split(/\s+/);
  const bottom = parts.length >= 3 ? parts[2] : parts[0];
  const value = Number.parseFloat(bottom ?? "0");

  return Number.isFinite(value) && bottom?.endsWith("px") ? value : 0;
};

/** True when `node` sits within `marginPx` below the bottom of `root`. */
export const isSentinelInRange = (
  node: Element,
  root: HTMLElement | null,
  marginPx: number
): boolean => {
  if (!node.isConnected) {
    return false;
  }

  const rect = node.getBoundingClientRect();
  const viewportBottom = root
    ? root.getBoundingClientRect().bottom
    : window.innerHeight;
  const viewportTop = root ? root.getBoundingClientRect().top : 0;

  return (
    rect.top <= viewportBottom + marginPx &&
    rect.bottom >= viewportTop - marginPx
  );
};

const nextFrames = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });

/**
 * Loads the next page when the sentinel at the end of a list comes within
 * `rootMargin` of the viewport.
 *
 * It used to load once per "arrival" and only re-arm after the sentinel had
 * been out of range for 200ms. Two cases froze a feed for good: a page too
 * short to push the sentinel out (it never left, so it never re-armed), and a
 * fast fling that brought the sentinel back inside 200ms (the re-arm timer was
 * cancelled and never ran again). Now nothing is "used up": whenever the
 * sentinel is really in range and no load is running, the next page loads, and
 * every finished load measures where the sentinel ended up and keeps going
 * while it is still in range.
 */
const useLoadMoreOnIntersect = (
  onLoadMore: () => void | Promise<void>,
  {
    disabled = false,
    root = null,
    rootMargin = "200px"
  }: UseLoadMoreOnIntersectOptions = {}
) => {
  const [observerRef, entry] = useIntersectionObserver({
    root,
    rootMargin,
    threshold: 0
  });

  const nodeRef = useRef<Element | null>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  const disabledRef = useRef(disabled);
  const rootRef = useRef(root);
  const marginPxRef = useRef(parseRootMarginBottomPx(rootMargin));
  const isLoadingRef = useRef(false);
  const chainedLoadsRef = useRef(0);
  const isMountedRef = useRef(true);

  onLoadMoreRef.current = onLoadMore;
  disabledRef.current = disabled;
  rootRef.current = root;
  marginPxRef.current = parseRootMarginBottomPx(rootMargin);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const runLoad = useCallback(async (): Promise<void> => {
    if (isLoadingRef.current || disabledRef.current) {
      return;
    }

    isLoadingRef.current = true;

    try {
      await onLoadMoreRef.current();
    } finally {
      isLoadingRef.current = false;
    }

    // Let the new rows lay out, then look again: a page that did not push the
    // sentinel out of range needs the next one, or the feed stops here.
    await nextFrames();

    const node = nodeRef.current;

    if (
      !isMountedRef.current ||
      !node ||
      disabledRef.current ||
      chainedLoadsRef.current >= MAX_CHAINED_LOADS ||
      !isSentinelInRange(node, rootRef.current, marginPxRef.current)
    ) {
      return;
    }

    chainedLoadsRef.current += 1;
    await runLoad();
  }, []);

  useEffect(() => {
    if (!entry) {
      return;
    }

    if (!entry.isIntersecting) {
      // The reader moved away from the end: the next arrival starts fresh.
      chainedLoadsRef.current = 0;
      return;
    }

    // A running load re-checks the sentinel itself when it finishes.
    if (disabledRef.current || isLoadingRef.current) {
      return;
    }

    const node = nodeRef.current;

    // The last entry outlives its sentinel. A feed takes the sentinel away
    // while loaded rows still wait to be painted; trusting the old "visible"
    // then loaded page after page with nobody near the end.
    if (
      !node ||
      !isSentinelInRange(node, rootRef.current, marginPxRef.current)
    ) {
      return;
    }

    void runLoad();
    // Not on `disabled`: it flips on every load, and re-reading the same entry
    // each time went around MAX_CHAINED_LOADS. The effect below covers it.
  }, [entry, runLoad]);

  // The parent's own loading flag (`disabled`) can clear after our load
  // promise settles. If the reader is still at the end by then, continue.
  useEffect(() => {
    if (disabled || isLoadingRef.current) {
      return;
    }

    const node = nodeRef.current;

    if (
      node &&
      chainedLoadsRef.current < MAX_CHAINED_LOADS &&
      isSentinelInRange(node, rootRef.current, marginPxRef.current)
    ) {
      chainedLoadsRef.current += 1;
      void runLoad();
    }
  }, [disabled, runLoad]);

  return useCallback(
    (node: Element | null) => {
      nodeRef.current = node;
      observerRef(node as never);
    },
    [observerRef]
  );
};

export default useLoadMoreOnIntersect;
