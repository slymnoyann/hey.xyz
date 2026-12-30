import type { NavigateFunction } from "react-router";
import { resolveDetailOverlayPortContent } from "@/helpers/navigation/detailOverlayScrollPort";
import { isDirectOverlayChildOfHome } from "@/helpers/navigation/homeKeepAlivePaths";
import { slidePageOut } from "@/helpers/navigation/pageSlide";
import safeStartViewTransition from "@/helpers/safeStartViewTransition";

/**
 * True when the entry behind this one is a page of the app. A page opened from
 * a link elsewhere has that other site behind it: the arrow in the page leads
 * home then, and only the browser's own back button leaves.
 */
export const canGoBackInApp = (): boolean => {
  const { length, state } = globalThis.window.history;
  // The router numbers its entries from 0.
  const index = (state as { idx?: unknown } | null)?.idx;

  return typeof index === "number" ? index > 0 : length > 1;
};

export const navigateBackWithHistoryFallback = (
  navigate: NavigateFunction,
  fallbackPath = "/",
  pathname = globalThis.window?.location.pathname ?? ""
): void => {
  if (canGoBackInApp()) {
    if (resolveDetailOverlayPortContent(pathname) != null) {
      slidePageOut(() => navigate(-1));
      return;
    }

    safeStartViewTransition(() => navigate(-1));
    return;
  }

  safeStartViewTransition(() => navigate(fallbackPath));
};

/**
 * Home nav from a direct keep-alive detail overlay (`/` → overlay) should pop
 * so the feed layer restores without adding a duplicate entry. Deeper stacks
 * (`/` → `/u/a` → `/u/b`) fall through to normal `/` navigation so tapping Home
 * never bounces the reader to an intermediate profile or post.
 */
export const shouldHomeRestoreFeedFromDetailOverlay = (
  pathname: string,
  targetRoute: string
): boolean =>
  targetRoute === "/" &&
  isDirectOverlayChildOfHome() &&
  resolveDetailOverlayPortContent(pathname) != null;
