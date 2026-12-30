import type { ComponentType } from "react";

const COLD_BOOT_PRELOAD_BLOCK_MS = 6000;
const coldBootStartedAt =
  typeof performance === "undefined" ? 0 : performance.now();

let viewPostChunkPromise: Promise<unknown> | null = null;
let PreloadedViewPost: ComponentType | null = null;
const preloadListeners = new Set<() => void>();

const notifyPreloadListeners = (): void => {
  for (const listener of preloadListeners) {
    listener();
  }
};

interface PreloadViewPostChunkOptions {
  /** Bypass cold-boot idle block — use on pointerdown / click navigation intent. */
  force?: boolean;
}

export const preloadViewPostChunk = (
  options?: PreloadViewPostChunkOptions
): void => {
  if (
    !options?.force &&
    performance.now() - coldBootStartedAt < COLD_BOOT_PRELOAD_BLOCK_MS
  ) {
    return;
  }

  viewPostChunkPromise ??= import("@/components/Post")
    .then((module) => {
      PreloadedViewPost = module.default;
      notifyPreloadListeners();
      return module;
    })
    .catch((error) => {
      // Speculative prefetch: a failure must never surface as an unhandled
      // rejection (that path used to reload the whole page). Clear the cached
      // promise so the next navigation intent retries.
      viewPostChunkPromise = null;

      if (import.meta.env.DEV) {
        console.warn(
          "ViewPost chunk prefetch failed; will retry on intent",
          error
        );
      }

      return null;
    });
  void viewPostChunkPromise;
};

/** Sync component when the ViewPost chunk has already resolved; otherwise null. */
export const getPreloadedViewPost = (): ComponentType | null =>
  PreloadedViewPost;

export const subscribeViewPostPreload = (
  onStoreChange: () => void
): (() => void) => {
  preloadListeners.add(onStoreChange);

  return () => {
    preloadListeners.delete(onStoreChange);
  };
};
