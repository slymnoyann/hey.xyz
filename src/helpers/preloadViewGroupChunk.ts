import type { ComponentType } from "react";

const COLD_BOOT_PRELOAD_BLOCK_MS = 6000;
const coldBootStartedAt =
  typeof performance === "undefined" ? 0 : performance.now();

let viewGroupChunkPromise: Promise<unknown> | null = null;
let PreloadedViewGroup: ComponentType | null = null;
const preloadListeners = new Set<() => void>();

const notifyViewGroupPreload = (): void => {
  for (const listener of preloadListeners) {
    listener();
  }
};

interface PreloadViewGroupChunkOptions {
  /** Bypass cold-boot idle block — use on pointerdown / click navigation intent. */
  force?: boolean;
}

export const preloadViewGroupChunk = (
  options?: PreloadViewGroupChunkOptions
): void => {
  if (
    !options?.force &&
    performance.now() - coldBootStartedAt < COLD_BOOT_PRELOAD_BLOCK_MS
  ) {
    return;
  }

  viewGroupChunkPromise ??= import("@/components/Group")
    .then((module) => {
      PreloadedViewGroup = module.default;
      notifyViewGroupPreload();
      return module;
    })
    .catch((error) => {
      // Speculative prefetch: swallow and retry on the next intent instead of
      // bubbling an unhandled rejection into the stale-asset reload handler.
      viewGroupChunkPromise = null;

      if (import.meta.env.DEV) {
        console.warn(
          "ViewGroup chunk prefetch failed; will retry on intent",
          error
        );
      }

      return null;
    });
  void viewGroupChunkPromise;
};

export const getPreloadedViewGroup = (): ComponentType | null =>
  PreloadedViewGroup;

export const subscribeViewGroupPreload = (
  onStoreChange: () => void
): (() => void) => {
  preloadListeners.add(onStoreChange);
  return () => {
    preloadListeners.delete(onStoreChange);
  };
};
