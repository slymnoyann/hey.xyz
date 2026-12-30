import { isCompactNavigationViewport } from "@/helpers/navigation/sharedElementMorph";

const SEEN_MIN_INTERSECTION_RATIO = 0.35;
/**
 * A post taller than about three screens can never show 35% of itself, so
 * long threads and articles were never counted. Filling a third of the
 * screen is seeing it just as well.
 */
const SEEN_MIN_VIEWPORT_COVERAGE = 0.35;
const SEEN_THRESHOLDS = [0, 0.1, 0.2, SEEN_MIN_INTERSECTION_RATIO, 0.5, 1];
const MAX_PREFETCHED_POST_IDS = 250;

interface SeenObserverEntry {
  onSeen: () => void;
  onUnseen: () => void;
}

interface PrefetchObserverEntry {
  onPrefetch: () => void;
  postId: string;
}

const seenHandlers = new WeakMap<Element, SeenObserverEntry>();
const prefetchHandlers = new WeakMap<Element, PrefetchObserverEntry>();
const viewportPrefetchedPostIds = new Set<string>();

let sharedSeenObserver: IntersectionObserver | null = null;
let sharedPrefetchObserver: IntersectionObserver | null = null;

const isElementVisiblyActive = (element: Element): boolean => {
  if (typeof document !== "undefined" && document.hidden) {
    return false;
  }

  return !element.closest("[hidden], [inert], [aria-hidden='true']");
};

const isSaveDataEnabled = (): boolean => {
  if (typeof navigator === "undefined") {
    return false;
  }

  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;

  return Boolean(connection?.saveData);
};

const isSeenEnough = (entry: IntersectionObserverEntry): boolean => {
  if (!entry.isIntersecting) {
    return false;
  }

  if (entry.intersectionRatio >= SEEN_MIN_INTERSECTION_RATIO) {
    return true;
  }

  const viewportHeight = entry.rootBounds?.height ?? 0;

  return (
    viewportHeight > 0 &&
    entry.intersectionRect.height >= viewportHeight * SEEN_MIN_VIEWPORT_COVERAGE
  );
};

const getSharedSeenObserver = (): IntersectionObserver | null => {
  if (typeof IntersectionObserver === "undefined") {
    return null;
  }

  if (!sharedSeenObserver) {
    sharedSeenObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const handler = seenHandlers.get(entry.target);

          if (!handler) {
            continue;
          }

          if (isElementVisiblyActive(entry.target) && isSeenEnough(entry)) {
            handler.onSeen();
          } else {
            handler.onUnseen();
          }
        }
      },
      { threshold: SEEN_THRESHOLDS }
    );
  }

  return sharedSeenObserver;
};

const getSharedPrefetchObserver = (): IntersectionObserver | null => {
  if (typeof IntersectionObserver === "undefined") {
    return null;
  }

  if (!sharedPrefetchObserver) {
    sharedPrefetchObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }

          const handler = prefetchHandlers.get(entry.target);
          if (!handler) {
            continue;
          }

          if (!isElementVisiblyActive(entry.target)) {
            continue;
          }

          observer.unobserve(entry.target);
          prefetchHandlers.delete(entry.target);

          if (viewportPrefetchedPostIds.has(handler.postId)) {
            continue;
          }

          if (viewportPrefetchedPostIds.size >= MAX_PREFETCHED_POST_IDS) {
            viewportPrefetchedPostIds.clear();
          }
          viewportPrefetchedPostIds.add(handler.postId);
          handler.onPrefetch();
        }
      },
      { rootMargin: "200px 0px" }
    );
  }

  return sharedPrefetchObserver;
};

export const observePostSeen = (
  element: Element,
  callbacks: SeenObserverEntry
): (() => void) => {
  const observer = getSharedSeenObserver();

  if (!observer) {
    return () => {};
  }

  seenHandlers.set(element, callbacks);
  observer.observe(element);

  return () => {
    seenHandlers.delete(element);
    observer.unobserve(element);
  };
};

/**
 * Shared viewport prefetch observer for desktop feeds. Compact/mobile devices
 * skip eager scroll-by prefetching (taps already warm on `pointerdown` and
 * `click`) so fast scrolling never spams Apollo cache writes or network calls.
 */
export const observePostViewportPrefetch = (
  element: Element,
  postId: string,
  onPrefetch: () => void
): (() => void) => {
  if (
    !postId ||
    viewportPrefetchedPostIds.has(postId) ||
    isCompactNavigationViewport() ||
    isSaveDataEnabled()
  ) {
    return () => {};
  }

  const observer = getSharedPrefetchObserver();

  if (!observer) {
    return () => {};
  }

  prefetchHandlers.set(element, { onPrefetch, postId });
  observer.observe(element);

  return () => {
    prefetchHandlers.delete(element);
    observer.unobserve(element);
  };
};
