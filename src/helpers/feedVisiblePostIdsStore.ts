export interface FeedVisiblePostIdsStore {
  getVisiblePostIds: () => ReadonlySet<string>;
  isPostIdNear: (postId: string) => boolean;
  isPostIdVisible: (postId: string) => boolean;
  observePost: (element: Element, postId: string) => () => void;
  setScrollRoot: (scrollRoot: Element | null) => void;
  subscribe: (listener: () => void) => () => void;
}

const EMPTY_VISIBLE_POST_IDS: ReadonlySet<string> = new Set<string>();

/**
 * Comfortably more than one screen of lead time, in both scroll directions, so
 * a post that is about to be read has its translation already in flight.
 * Prefetching is the whole point of this margin: a first translation takes
 * 1.7-3.6s, which the reader currently spends staring at the source text.
 */
const NEAR_VIEWPORT_ROOT_MARGIN = "150% 0px 150% 0px";

const arePostIdSetsEqual = (
  left: ReadonlySet<string>,
  right: ReadonlySet<string>
): boolean => {
  if (left.size !== right.size) {
    return false;
  }

  for (const postId of left) {
    if (!right.has(postId)) {
      return false;
    }
  }

  return true;
};

/**
 * Tracks which posts are on screen for one feed instance.
 *
 * The same post id can be mounted twice (a feed row and a quote nested in
 * another row), so intersection state is kept per element and collapsed into
 * ids only when something actually changes. Callers subscribe instead of
 * reading a React state value, which keeps a scroll-driven signal from
 * re-rendering every post in the feed.
 *
 * Two observers run over the same elements: one exact, one expanded by
 * `NEAR_VIEWPORT_ROOT_MARGIN`. "Visible" stays honest for anything that must
 * only happen on screen (view counts, manual translate), while "near" lets
 * translation start early without lighting up an off-screen post as seen.
 */
export const createFeedVisiblePostIdsStore = (): FeedVisiblePostIdsStore => {
  const listeners = new Set<() => void>();
  const postIdByElement = new Map<Element, string>();
  const intersectingElements = new Set<Element>();
  const nearElements = new Set<Element>();
  let visiblePostIds: ReadonlySet<string> = EMPTY_VISIBLE_POST_IDS;
  let nearPostIds: ReadonlySet<string> = EMPTY_VISIBLE_POST_IDS;
  let observer: IntersectionObserver | null = null;
  let nearObserver: IntersectionObserver | null = null;
  let scrollRoot: Element | null = null;

  const collectPostIds = (elements: Set<Element>): ReadonlySet<string> => {
    const postIds = new Set<string>();

    for (const element of elements) {
      const postId = postIdByElement.get(element);

      if (postId) {
        postIds.add(postId);
      }
    }

    return postIds;
  };

  const publishVisiblePostIds = () => {
    const nextVisiblePostIds = collectPostIds(intersectingElements);
    const nextNearPostIds = collectPostIds(nearElements);
    const didVisibleChange = !arePostIdSetsEqual(
      nextVisiblePostIds,
      visiblePostIds
    );
    const didNearChange = !arePostIdSetsEqual(nextNearPostIds, nearPostIds);

    if (!didVisibleChange && !didNearChange) {
      return;
    }

    visiblePostIds = nextVisiblePostIds;
    nearPostIds = nextNearPostIds;

    for (const listener of listeners) {
      listener();
    }
  };

  const handleIntersections: IntersectionObserverCallback = (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        intersectingElements.add(entry.target);
      } else {
        intersectingElements.delete(entry.target);
      }
    }

    publishVisiblePostIds();
  };

  const handleNearIntersections: IntersectionObserverCallback = (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        nearElements.add(entry.target);
      } else {
        nearElements.delete(entry.target);
      }
    }

    publishVisiblePostIds();
  };

  const ensureObserver = (): IntersectionObserver | null => {
    if (observer || typeof IntersectionObserver === "undefined") {
      return observer;
    }

    observer = new IntersectionObserver(handleIntersections, {
      root: scrollRoot
    });
    nearObserver = new IntersectionObserver(handleNearIntersections, {
      root: scrollRoot,
      rootMargin: NEAR_VIEWPORT_ROOT_MARGIN
    });

    for (const element of postIdByElement.keys()) {
      observer.observe(element);
      nearObserver.observe(element);
    }

    return observer;
  };

  const disposeObservers = () => {
    observer?.disconnect();
    nearObserver?.disconnect();
    observer = null;
    nearObserver = null;
  };

  return {
    getVisiblePostIds: () => visiblePostIds,
    isPostIdNear: (postId) => nearPostIds.has(postId),
    isPostIdVisible: (postId) => visiblePostIds.has(postId),
    observePost: (element, postId) => {
      postIdByElement.set(element, postId);

      const activeObserver = ensureObserver();

      if (activeObserver) {
        activeObserver.observe(element);
        nearObserver?.observe(element);
      } else {
        // Without IntersectionObserver, treat every mounted post as visible so
        // visibility-gated work (translation, view counts) still runs.
        intersectingElements.add(element);
        nearElements.add(element);
        publishVisiblePostIds();
      }

      return () => {
        observer?.unobserve(element);
        nearObserver?.unobserve(element);
        postIdByElement.delete(element);
        intersectingElements.delete(element);
        nearElements.delete(element);
        publishVisiblePostIds();
      };
    },
    setScrollRoot: (nextScrollRoot) => {
      if (nextScrollRoot === scrollRoot) {
        return;
      }

      scrollRoot = nextScrollRoot;

      if (typeof IntersectionObserver === "undefined") {
        return;
      }

      disposeObservers();
      intersectingElements.clear();
      nearElements.clear();
      // The published sets intentionally survive until the new observers
      // report; clearing them here would briefly blank visibility and cancel
      // in-flight translation requests.
      ensureObserver();
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    }
  };
};
