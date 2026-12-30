import type { ComponentType, LazyExoticComponent } from "react";
import { lazy } from "react";

interface LazyRetryOptions {
  /** Extra attempts after the first failure. Default 1. */
  retries?: number;
  /** Delay before each retry. Default 250 ms. */
  delayMs?: number;
}

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    globalThis.setTimeout(resolve, ms);
  });

/**
 * Retries a dynamic import, then rethrows the last error.
 *
 * A dev server restart, an `optimizeDeps` re-bundle or an HMR invalidation
 * leaves the open tab holding module URLs from the previous graph. The next
 * dynamic import of a never-loaded chunk then rejects with "Failed to fetch
 * dynamically imported module" even though the file itself is fine on the
 * server, which surfaced as the full-page error screen when opening the
 * composer.
 *
 * Retrying the same specifier after a short delay fixes the common case: Vite
 * has finished re-optimizing and serves the module again. The rejection is
 * rethrown after the last attempt so a genuine compile error still reaches the
 * error boundary (and the Vite overlay) instead of being swallowed.
 */
export const retryingImport = async <T>(
  factory: () => Promise<T>,
  { delayMs = 250, retries = 1 }: LazyRetryOptions = {}
): Promise<T> => {
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await factory();
    } catch (error) {
      lastError = error;

      if (attempt < retries) {
        await wait(delayMs);
      }
    }
  }

  throw lastError;
};

/**
 * `React.lazy` with `retryingImport`. The generic mirrors React's own
 * (`ComponentType<any>`) so the wrapped component keeps its prop types.
 */
export const lazyWithRetry = <T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  options: LazyRetryOptions = {}
): LazyExoticComponent<T> => lazy(() => retryingImport(factory, options));

export default lazyWithRetry;

const RenderNothing = (): null => null;

/**
 * For `lazy()` pieces a page can live without — menus, follow buttons,
 * dialogs, link previews, players. Retries like `retryingImport`, then
 * resolves to a component that renders nothing instead of rejecting.
 *
 * A rejected lazy throws to the nearest error boundary, which for most of
 * the tree is the root one: one missing menu chunk replaced the whole profile
 * with the error screen. That is what Google's URL Inspection showed once it
 * stopped fetching scripts after its resource budget, and what a flaky
 * connection or a deploy that removed a hashed file does to a visitor. Keep
 * plain `lazy()` for the page itself, where the error screen and its Refresh
 * button are the right answer.
 *
 *   const PostMenu = lazy(() => optionalImport(() => import("./Menu")));
 */
export const optionalImport = <T extends { default: ComponentType<any> }>(
  factory: () => Promise<T>,
  options: LazyRetryOptions = {}
): Promise<T> =>
  retryingImport(factory, options).catch((error: unknown) => {
    console.warn("[optionalImport] skipped a component chunk:", error);

    return { default: RenderNothing } as unknown as T;
  });
