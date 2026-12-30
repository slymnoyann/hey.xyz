let commentFeedChunkPromise: Promise<unknown> | null = null;

/**
 * Warms the lazy `CommentFeed` chunk. The post page mounts the comments panel
 * the moment the route LCP settles; prefetching on an earlier tick means that
 * mount no longer waits for a chunk request on top of the first GraphQL page.
 */
export const preloadCommentFeedChunk = (): void => {
  commentFeedChunkPromise ??= import("@/components/Comment/CommentFeed").catch(
    (error) => {
      // Speculative prefetch: a failure must never surface as an unhandled
      // rejection. Clear the cached promise so the next mount retries.
      commentFeedChunkPromise = null;

      if (import.meta.env.DEV) {
        console.warn(
          "CommentFeed chunk prefetch failed; will retry on mount",
          error
        );
      }

      return null;
    }
  );

  void commentFeedChunkPromise;
};
