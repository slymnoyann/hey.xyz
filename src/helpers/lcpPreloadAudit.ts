/**
 * Diagnostic for the LCP preload target.
 *
 * Discover preloads one feed image, but the painted order is not the ranked
 * order (filters, low-substance drops, and repost collapsing all reshuffle it),
 * so the preloaded URL can differ from the image that actually becomes LCP.
 * That mismatch is invisible in Lighthouse — the page still renders — so the
 * only way to know whether a fix worked is to compare the two URLs directly.
 */

const IMAGEKIT_TRANSFORM_PREFIX = "tr:";
const GROVE_THUMBNAIL_SEGMENT = /^thumbnailDimension(\d+)$/;
const TRANSFORM_WIDTH = /w-(\d+)/;
const REPORT_DELAY_MS = 6000;
const REPORT_IDLE_TIMEOUT_MS = 4000;

// Wait REPORT_DELAY_MS, then report on the next idle tick (at most
// REPORT_IDLE_TIMEOUT_MS later). Deliberately not `scheduleIdle`: that helper
// reads the scroll-idle store, which imports React, and this module is loaded
// from the pre-React early-feed graph (`pnpm check:early-feed`).
const scheduleReport = (callback: () => void): void => {
  setTimeout(() => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(callback, {
        timeout: REPORT_IDLE_TIMEOUT_MS
      });
    } else {
      setTimeout(callback, REPORT_IDLE_TIMEOUT_MS);
    }
  }, REPORT_DELAY_MS);
};

interface NormalizedLcpResource {
  assetKey: string;
  width: number | null;
}

interface LcpEntrySnapshot {
  tag: string | null;
  url: string | null;
}

export interface LcpPreloadAuditSnapshot {
  actualUrl: string | null;
  isActualImage: boolean;
  mismatched: boolean;
  preloadTargets: string[];
}

const preloadedTargets = new Set<string>();
let lastLcpEntry: LcpEntrySnapshot | null = null;
let hasInstalledListeners = false;
let hasReported = false;
let observer: PerformanceObserver | null = null;

/**
 * Reduce a media URL to the identity that matters for LCP: the asset path plus
 * the requested pixel width. Transform segments differ between the mobile and
 * desktop candidates of the same asset, so a raw string comparison would
 * report a mismatch for a correctly preloaded image.
 */
export const normalizeLcpResource = (
  raw: string | null | undefined
): NormalizedLcpResource | null => {
  if (!raw) {
    return null;
  }

  let parsed: URL;

  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }

  const assetSegments: string[] = [];
  let width: number | null = null;

  for (const segment of parsed.pathname.split("/")) {
    if (!segment) {
      continue;
    }

    if (segment.startsWith(IMAGEKIT_TRANSFORM_PREFIX)) {
      const widthMatch = segment.match(TRANSFORM_WIDTH);
      if (widthMatch) {
        width = Number(widthMatch[1]);
      }
      continue;
    }

    const thumbnailMatch = segment.match(GROVE_THUMBNAIL_SEGMENT);
    if (thumbnailMatch) {
      width = Number(thumbnailMatch[1]);
      continue;
    }

    assetSegments.push(segment);
  }

  return {
    assetKey: `${parsed.host}/${assetSegments.join("/")}`,
    width
  };
};

export const areSameLcpResource = (
  left: string | null | undefined,
  right: string | null | undefined
): boolean => {
  const a = normalizeLcpResource(left);
  const b = normalizeLcpResource(right);

  if (!a || !b) {
    return false;
  }

  return a.assetKey === b.assetKey && a.width === b.width;
};

const startObserver = (): void => {
  if (
    observer ||
    typeof PerformanceObserver === "undefined" ||
    typeof performance === "undefined"
  ) {
    return;
  }

  try {
    observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const painted = entry as PerformanceEntry & {
          element?: Element | null;
          url?: string;
        };
        const element = painted.element as HTMLImageElement | null;
        const url = painted.url || element?.currentSrc || null;

        lastLcpEntry = {
          tag: element?.tagName ?? null,
          url
        };
      }
    });
    // Buffered entries cover an LCP that painted before the first preload.
    observer.observe({ buffered: true, type: "largest-contentful-paint" });
  } catch {
    observer = null;
  }
};

/** True when the last preload this page issued points at the measured LCP image. */
export const getLcpPreloadAudit = (): LcpPreloadAuditSnapshot => {
  const targets = [...preloadedTargets];
  const actualUrl = lastLcpEntry?.url ?? null;
  const isActualImage = lastLcpEntry?.tag === "IMG";
  const matches = actualUrl
    ? targets.some((target) => areSameLcpResource(target, actualUrl))
    : false;

  return {
    actualUrl,
    isActualImage,
    mismatched: isActualImage && targets.length > 0 && !matches,
    preloadTargets: targets
  };
};

const reportMismatch = (): void => {
  if (hasReported) {
    return;
  }

  const audit = getLcpPreloadAudit();

  if (!audit.mismatched) {
    return;
  }

  hasReported = true;

  if (import.meta.env.DEV) {
    console.warn("[lcp] preload target is not the painted LCP image", audit);
  }

  if (typeof umami !== "undefined") {
    umami.track("lcp_preload_mismatch", {
      actual: audit.actualUrl ?? "",
      preloaded: audit.preloadTargets[0] ?? ""
    });
  }
};

const installListeners = (): void => {
  if (hasInstalledListeners || typeof window === "undefined") {
    return;
  }

  hasInstalledListeners = true;
  startObserver();

  window.addEventListener("pagehide", reportMismatch, { once: true });
  scheduleReport(reportMismatch);

  // Measurement hook: the Playwright harness reads this instead of scraping
  // console output, which the production build does not emit.
  (window as unknown as Record<string, unknown>).__heyLcpPreloadAudit =
    getLcpPreloadAudit;
};

/**
 * Remember every candidate URL of a preload (href plus srcset entries). The
 * browser chooses one candidate from srcset, so all of them are valid targets.
 */
export const recordLcpPreloadTarget = (urls: readonly string[]): void => {
  if (urls.length === 0) {
    return;
  }

  installListeners();

  for (const url of urls) {
    if (url) {
      preloadedTargets.add(url);
    }
  }
};

export const resetLcpPreloadAuditForTests = (): void => {
  preloadedTargets.clear();
  lastLcpEntry = null;
  hasReported = false;
};
