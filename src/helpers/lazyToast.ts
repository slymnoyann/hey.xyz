import type { toast as SonnerToast } from "sonner";

type Toast = typeof SonnerToast;

let pendingToast: Promise<Toast> | null = null;

const loadToast = (): Promise<Toast> => {
  pendingToast ??= import("@/helpers/sonnerToastFacade").then(
    (module) => module.toast
  );

  return pendingToast;
};

/**
 * Runs a sonner call once the library has loaded, for code on the cold path
 * (Layout, session notices, sidebar cards). A static `import { toast }` there
 * pulls all of sonner into the entry chunk even though the Toaster itself is
 * deferred. Calls keep their order: each one chains on the same promise.
 */
export const withToast = (run: (toast: Toast) => void): void => {
  void loadToast().then(run, () => {
    // Chunk failed to load (offline / deploy swap): allow a retry next call.
    pendingToast = null;
  });
};

/**
 * Fetches the library ahead of a notice that can only be needed once the
 * network is gone, when it is too late to download it.
 */
export const preloadToast = (): void => {
  void loadToast().catch(() => {
    pendingToast = null;
  });
};
