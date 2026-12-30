import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";

export const INTERACTIVE_POP_EDGE_PX = 24;
export const INTERACTIVE_POP_COMMIT_RATIO = 0.35;
export const INTERACTIVE_POP_FLICK_VELOCITY_PX_MS = 0.45;

const COMPACT_VIEWPORT_QUERY = "(max-width: 1023px)";
const COARSE_POINTER_QUERY = "(pointer: coarse)";

export const prefersReducedMotion = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

export const isCompactNavigationViewport = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia(COMPACT_VIEWPORT_QUERY).matches;
};

export const isCoarsePointerDevice = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia(COARSE_POINTER_QUERY).matches;
};

/**
 * View transitions snapshot the full viewport (including keep-alive layers) and
 * stall touch input on compact/mobile GPUs. Restrict them to fine-pointer
 * desktop viewports where rasterizing the snapshot is cheap.
 */
export const shouldUseViewTransition = (): boolean => {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return false;
  }

  if (
    prefersReducedMotion() ||
    isCompactNavigationViewport() ||
    isCoarsePointerDevice() ||
    document.visibilityState === "hidden"
  ) {
    return false;
  }

  return (
    typeof (document as Document & { startViewTransition?: unknown })
      .startViewTransition === "function"
  );
};

/** Avatar / community-icon morph — only when view transitions are enabled. */
export const shouldUseSharedElementMorph = (): boolean =>
  shouldUseViewTransition() && isCompactNavigationViewport();

type ViewTransitionTier = "mobile" | "tablet" | "desktop";

const resolveViewTransitionTier = (): ViewTransitionTier => {
  if (typeof window === "undefined") {
    return "desktop";
  }

  if (window.matchMedia(MOBILE_MAX_WIDTH_QUERY).matches) {
    return "mobile";
  }

  if (window.matchMedia("(max-width: 1023px)").matches) {
    return "tablet";
  }

  return "desktop";
};

export const applyViewTransitionTier = (): void => {
  if (typeof document === "undefined") {
    return;
  }

  const tier = resolveViewTransitionTier();

  // Writing an <html> attribute restyles the page, even with the same value.
  if (document.documentElement.dataset.vtTier !== tier) {
    document.documentElement.dataset.vtTier = tier;
  }
};
