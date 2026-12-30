/**
 * Lazy chunk preload for the logged-in For You feed.
 *
 * A failed import is dropped. Vite often answers "Failed to fetch dynamically
 * imported module" for one request while it rebuilds, and keeping that
 * rejection made every later render of the home feed fail until a full reload.
 */
const guardChunk = <T>(
  slot: { promise: Promise<T> | null },
  load: () => Promise<T>
): Promise<T> => {
  const pending = load().then(
    (value) => value,
    async (error: unknown) => {
      await new Promise((resolve) => {
        setTimeout(resolve, 200);
      });

      return load().then(
        (value) => value,
        (retryError: unknown) => {
          if (slot.promise === pending) {
            slot.promise = null;
          }

          throw retryError ?? error;
        }
      );
    }
  );

  void pending.catch(() => undefined);
  slot.promise = pending;

  return pending;
};

const highlightsSlot: {
  promise: Promise<typeof import("@/components/Home/HomeHighlights")> | null;
} = { promise: null };

const timelineSlot: {
  promise: Promise<typeof import("@/components/Home/Timeline")> | null;
} = { promise: null };

const allPostsSlot: {
  promise: Promise<typeof import("@/components/Home/HomeAllPosts")> | null;
} = { promise: null };

export const preloadHomeAllPostsChunk = (): Promise<
  typeof import("@/components/Home/HomeAllPosts")
> => {
  allPostsSlot.promise ??= guardChunk(
    allPostsSlot,
    () => import("@/components/Home/HomeAllPosts")
  );

  return allPostsSlot.promise;
};

export const preloadHomeHighlightsChunk = (): Promise<
  typeof import("@/components/Home/HomeHighlights")
> => {
  highlightsSlot.promise ??= guardChunk(
    highlightsSlot,
    () => import("@/components/Home/HomeHighlights")
  );

  return highlightsSlot.promise;
};

export const preloadHomeTimelineChunk = (): Promise<
  typeof import("@/components/Home/Timeline")
> => {
  timelineSlot.promise ??= guardChunk(
    timelineSlot,
    () => import("@/components/Home/Timeline")
  );

  return timelineSlot.promise;
};

/** Warm the guest default Discover tab chunk on the home cold path. */
export const warmGuestHomeFeedColdPath = (): void => {
  void preloadHomeHighlightsChunk();
};
