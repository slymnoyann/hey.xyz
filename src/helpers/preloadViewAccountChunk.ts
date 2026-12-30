import type { ComponentType } from "react";

const COLD_BOOT_PRELOAD_BLOCK_MS = 6000;
const coldBootStartedAt =
  typeof performance === "undefined" ? 0 : performance.now();

let viewAccountChunkPromise: Promise<unknown> | null = null;
let PreloadedViewAccount: ComponentType | null = null;
const preloadListeners = new Set<() => void>();

const notifyViewAccountPreload = (): void => {
  for (const listener of preloadListeners) {
    listener();
  }
};

interface PreloadViewAccountChunkOptions {
  /** Bypass cold-boot idle block — use on pointerdown / click navigation intent. */
  force?: boolean;
}

export const preloadViewAccountChunk = (
  options?: PreloadViewAccountChunkOptions
): void => {
  if (
    !options?.force &&
    performance.now() - coldBootStartedAt < COLD_BOOT_PRELOAD_BLOCK_MS
  ) {
    return;
  }

  viewAccountChunkPromise ??= import("@/components/Account")
    .then((module) => {
      PreloadedViewAccount = module.default;
      notifyViewAccountPreload();
      return module;
    })
    .catch((error) => {
      // Speculative prefetch: swallow and retry on the next intent instead of
      // bubbling an unhandled rejection into the stale-asset reload handler.
      viewAccountChunkPromise = null;

      if (import.meta.env.DEV) {
        console.warn(
          "ViewAccount chunk prefetch failed; will retry on intent",
          error
        );
      }

      return null;
    });
  void viewAccountChunkPromise;
};

/** Sync component when the ViewAccount chunk has already resolved; otherwise null. */
export const getPreloadedViewAccount = (): ComponentType | null =>
  PreloadedViewAccount;

export const subscribeViewAccountPreload = (
  onStoreChange: () => void
): (() => void) => {
  preloadListeners.add(onStoreChange);
  return () => {
    preloadListeners.delete(onStoreChange);
  };
};
