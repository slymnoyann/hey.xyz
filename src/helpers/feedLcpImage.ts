import { TRANSFORMS } from "@/data/constants";
import type { FeedViewportTier } from "@/helpers/mobileFeedPerformance";
import {
  getFeedAttachmentColumnWidthPx,
  resolveFeedMediaFrame
} from "@/helpers/resolveFeedMediaFrame";
import { registerServerRenderReset } from "@/helpers/ssr/serverRenderState";

let hasClaimedFeedLcpImage = false;
let feedEagerImageClaims = 0;
/**
 * Early-feed can reserve the LCP slot for a first-row link-preview cover before
 * React mounts. Without this, a later Attachments tile (eager chunk) claims
 * fetchpriority=high while the real LCP element stays at auto.
 */
let isLinkPreviewLcpReserved = false;

let feedEagerCoverClaimsReset: (() => void) | null = null;

registerServerRenderReset(() => {
  hasClaimedFeedLcpImage = false;
  feedEagerImageClaims = 0;
  isLinkPreviewLcpReserved = false;
  feedEagerCoverClaimsReset?.();
});

/** First feed image tiles that may load eagerly (includes the LCP image). */
const FEED_EAGER_IMAGE_SLOT_COUNT = 2;

const FEED_LCP_MOBILE_MAX_WIDTH_PX = 640;
const FEED_LCP_MOBILE_DESCRIPTOR_PX = 780;
/**
 * `sizes` slot announced on phones. A real 100vw slot made every 3x phone pick
 * the 1000w file while the server preview had already fetched the 780w one, so
 * the first image downloaded twice. 780 / 195 = 4 keeps every phone on 780w,
 * which is already sharper than the column needs. CSS still sets the painted
 * width.
 */
const FEED_LCP_MOBILE_SLOT_PX = 195;
const FEED_LCP_DESKTOP_DESCRIPTOR_PX = 1000;
const COVER_LCP_MOBILE_DESCRIPTOR_PX = 780;
const COVER_LCP_DESKTOP_DESCRIPTOR_PX = 1350;

/** Default desktop slot when aspect is unknown — full attachment column. */
export const FEED_LCP_DESKTOP_COLUMN_PX =
  getFeedAttachmentColumnWidthPx("desktop");

/** Matches Attachments LCP `sizes` for feed primary images (column fallback). */
export const FEED_LCP_IMAGE_SIZES = buildFeedLcpImageSizes(
  FEED_LCP_DESKTOP_COLUMN_PX
);

/** Matches Cover `sizes` / PHP profile cover preload. */
export const PROFILE_COVER_LCP_SIZES = `(max-width: ${FEED_LCP_MOBILE_MAX_WIDTH_PX}px) 100vw, ${COVER_LCP_DESKTOP_DESCRIPTOR_PX}px`;

interface FeedLcpImagePreloadOptions {
  imagesizes?: string;
  imagesrcset?: string;
}

interface ResponsivePreloadHrefInput {
  desktopCssWidthPx: number;
  desktopSrc: string;
  mobileDescriptorPx: number;
  mobileSrc: string;
  sizesMaxWidthPx: number;
  /** Phone slot in CSS px; the viewport width when `sizes` says 100vw. */
  mobileCssWidthPx?: number;
  devicePixelRatio?: number;
  viewportWidthPx?: number;
}

interface ResolvedLcpPreload {
  href: string;
  imagesizes: string;
  imagesrcset: string;
}

interface ResolveFeedLcpPreloadOptions {
  /** Painted CSS width of the feed media frame (not the full column). */
  desktopCssWidthPx?: number;
  devicePixelRatio?: number;
  viewportWidthPx?: number;
}

/** Early path: hold the LCP claim for the first painted link-preview cover. */
export const reserveFeedLcpForLinkPreview = (): void => {
  if (hasClaimedFeedLcpImage) {
    return;
  }

  isLinkPreviewLcpReserved = true;
};

interface ClaimFeedLcpImageOptions {
  /** True when LinkPreviewCover is the reserved first-row LCP owner. */
  forLinkPreview?: boolean;
}

/** First feed image to mount claims LCP priority for this page load. */
export const claimFeedLcpImage = (
  options: ClaimFeedLcpImageOptions = {}
): boolean => {
  if (hasClaimedFeedLcpImage) {
    return false;
  }

  if (isLinkPreviewLcpReserved && !options.forLinkPreview) {
    return false;
  }

  hasClaimedFeedLcpImage = true;
  isLinkPreviewLcpReserved = false;

  if (feedEagerImageClaims < FEED_EAGER_IMAGE_SLOT_COUNT) {
    feedEagerImageClaims += 1;
  }

  return true;
};

/** Next feed primary images may use eager loading without LCP priority. */
export const claimFeedEagerImageSlot = (): boolean => {
  if (feedEagerImageClaims >= FEED_EAGER_IMAGE_SLOT_COUNT) {
    return false;
  }

  feedEagerImageClaims += 1;
  return true;
};

const FEED_EAGER_COVER_SLOT_COUNT = 2;
let feedEagerCoverClaims = 0;
feedEagerCoverClaimsReset = () => {
  feedEagerCoverClaims = 0;
  prefetchedFeedImageUrls.clear();
};

/**
 * Link preview cover slot: only the first rows load eagerly. An eager cover
 * adds its bytes to the critical window, so this is capped instead of applying
 * to every mounted feed row.
 */
export const claimFeedEagerCoverSlot = (): boolean => {
  if (feedEagerCoverClaims >= FEED_EAGER_COVER_SLOT_COUNT) {
    return false;
  }

  feedEagerCoverClaims += 1;
  return true;
};

export function buildFeedLcpImageSizes(desktopCssWidthPx: number): string {
  const width = Math.max(1, Math.round(desktopCssWidthPx));

  return `(max-width: ${FEED_LCP_MOBILE_MAX_WIDTH_PX}px) ${FEED_LCP_MOBILE_SLOT_PX}px, ${width}px`;
}

export const buildFeedLcpSrcSet = (
  mobileSrc: string,
  desktopSrc: string
): string =>
  `${mobileSrc} ${FEED_LCP_MOBILE_DESCRIPTOR_PX}w, ${desktopSrc} ${FEED_LCP_DESKTOP_DESCRIPTOR_PX}w`;

const COVER_LCP_RETINA_DESCRIPTOR_PX = 2016;

/**
 * The cover `<img>` and its preload must offer the same candidates. The image
 * also lists the 2016w retina file; the preload only had 780w/1350w, so on a
 * 2x screen the preload fetched 1350w, the image picked 2016w, and the cover
 * downloaded twice (the browser then warned that the preload went unused).
 * The retina URL is the desktop URL with the 2x transform, exactly as
 * `Cover` builds it.
 */
export const buildCoverLcpSrcSet = (
  mobileSrc: string,
  desktopSrc: string
): string => {
  const base = `${mobileSrc} ${COVER_LCP_MOBILE_DESCRIPTOR_PX}w, ${desktopSrc} ${COVER_LCP_DESKTOP_DESCRIPTOR_PX}w`;

  if (!desktopSrc.includes(TRANSFORMS.COVER)) {
    return base;
  }

  const retinaSrc = desktopSrc.replace(TRANSFORMS.COVER, TRANSFORMS.COVER_2X);

  return `${base}, ${retinaSrc} ${COVER_LCP_RETINA_DESCRIPTOR_PX}w`;
};

/**
 * CSS width the feed `<img>` will paint into, matching `resolveFeedMediaFrame`.
 * Used so preload `imagesizes` and the painted `sizes` stay identical.
 */
export const resolveFeedLcpDesktopCssWidthPx = ({
  height,
  imageCount = 1,
  tier = "desktop",
  width
}: {
  height?: number | null;
  imageCount?: number;
  tier?: FeedViewportTier;
  width?: number | null;
}): number =>
  resolveFeedMediaFrame({
    height,
    imageCount,
    isFeedSingleImage: imageCount === 1,
    mediaType: "image",
    tier,
    width
  }).frameWidthPx;

/**
 * Pick the srcset candidate the browser will request for `sizes`, so preload
 * `href` matches the `<img>` bytes (avoids unused-preload warnings).
 */
export const pickResponsivePreloadHref = ({
  desktopCssWidthPx,
  desktopSrc,
  devicePixelRatio,
  mobileCssWidthPx,
  mobileDescriptorPx,
  mobileSrc,
  sizesMaxWidthPx,
  viewportWidthPx
}: ResponsivePreloadHrefInput): string => {
  const viewport =
    viewportWidthPx ??
    (typeof window !== "undefined" ? window.innerWidth : desktopCssWidthPx);
  const dpr =
    devicePixelRatio ??
    (typeof window !== "undefined" ? window.devicePixelRatio || 1 : 2);
  const cssWidth =
    viewport <= sizesMaxWidthPx
      ? (mobileCssWidthPx ?? viewport)
      : desktopCssWidthPx;

  return cssWidth * dpr > mobileDescriptorPx ? desktopSrc : mobileSrc;
};

/** Browser-like w-descriptor pick: smallest candidate with width ≥ CSS×DPR. */
export const pickSrcSetCandidateByDpr = (
  mobileSrc: string,
  desktopSrc: string,
  desktopCssWidthPx: number,
  devicePixelRatio: number,
  viewportWidthPx = 1280
): string =>
  pickResponsivePreloadHref({
    desktopCssWidthPx,
    desktopSrc,
    devicePixelRatio,
    mobileCssWidthPx: FEED_LCP_MOBILE_SLOT_PX,
    mobileDescriptorPx: FEED_LCP_MOBILE_DESCRIPTOR_PX,
    mobileSrc,
    sizesMaxWidthPx: FEED_LCP_MOBILE_MAX_WIDTH_PX,
    viewportWidthPx
  });

export const resolveFeedLcpPreload = (
  mobileSrc: string,
  desktopSrc: string,
  options: ResolveFeedLcpPreloadOptions = {}
): ResolvedLcpPreload => {
  const desktopCssWidthPx =
    options.desktopCssWidthPx ?? FEED_LCP_DESKTOP_COLUMN_PX;
  const imagesizes = buildFeedLcpImageSizes(desktopCssWidthPx);
  const imagesrcset = buildFeedLcpSrcSet(mobileSrc, desktopSrc);

  return {
    href: pickResponsivePreloadHref({
      desktopCssWidthPx,
      desktopSrc,
      devicePixelRatio: options.devicePixelRatio,
      mobileCssWidthPx: FEED_LCP_MOBILE_SLOT_PX,
      mobileDescriptorPx: FEED_LCP_MOBILE_DESCRIPTOR_PX,
      mobileSrc,
      sizesMaxWidthPx: FEED_LCP_MOBILE_MAX_WIDTH_PX,
      viewportWidthPx: options.viewportWidthPx
    }),
    imagesizes,
    imagesrcset
  };
};

export const resolveCoverLcpPreload = (
  mobileSrc: string,
  desktopSrc: string
): ResolvedLcpPreload => ({
  href: pickResponsivePreloadHref({
    desktopCssWidthPx: COVER_LCP_DESKTOP_DESCRIPTOR_PX,
    desktopSrc,
    mobileDescriptorPx: COVER_LCP_MOBILE_DESCRIPTOR_PX,
    mobileSrc,
    sizesMaxWidthPx: FEED_LCP_MOBILE_MAX_WIDTH_PX
  }),
  imagesizes: PROFILE_COVER_LCP_SIZES,
  imagesrcset: buildCoverLcpSrcSet(mobileSrc, desktopSrc)
});

/**
 * srcset separates candidates with a comma, but an ImageKit transform embeds
 * commas inside the URL (`tr:w-780,f-auto,q-85`). Splitting on every comma
 * produced fragments like `tr:w-780` that are identical across different
 * assets, which made the preload dedupe treat a new image as already covered
 * and skip it entirely. Only a comma followed by a URL starts a new candidate.
 */
const parseSrcSetUrls = (srcset: string): string[] =>
  srcset
    .split(/,\s*(?=(?:https?:)?\/\/)/)
    .map((part) => part.trim().split(/\s+/)[0])
    .filter(Boolean);

const collectPreloadUrls = (element: Element): string[] => {
  const href = element.getAttribute("href");
  const srcset = element.getAttribute("imagesrcset");
  const urls = href ? [href] : [];

  if (srcset) {
    urls.push(...parseSrcSetUrls(srcset));
  }

  return urls;
};

/** True when an existing preload already covers one of the next LCP URLs. */
export const hasOverlappingImagePreloadUrl = (
  existingUrls: readonly string[],
  nextUrls: readonly string[]
): boolean => {
  if (existingUrls.length === 0 || nextUrls.length === 0) {
    return false;
  }

  const existing = new Set(existingUrls);

  return nextUrls.some((url) => existing.has(url));
};

/**
 * Current-page LCP only. Do not use for hover/nav intent — that should call
 * {@link prefetchFeedImage} to avoid unused `<link rel=preload>` warnings.
 * Skip when SSR (or an earlier client pass) already preloaded the same URL.
 */
const dropOtherImagePreloads = (keepHref: string): boolean => {
  const existing = Array.from(
    document.head.querySelectorAll('link[rel="preload"][as="image"]')
  );
  let alreadyExact = false;

  for (const element of existing) {
    const href = element.getAttribute("href");
    const srcset = element.getAttribute("imagesrcset");

    if (href === keepHref && !srcset) {
      alreadyExact = true;
      continue;
    }

    // Logo splash and responsive srcset preloads are not the painted LCP URL.
    element.remove();
  }

  return alreadyExact;
};

export const preloadFeedLcpImage = (
  src: string,
  options: FeedLcpImagePreloadOptions = {}
): void => {
  if (typeof document === "undefined" || !src) {
    return;
  }

  const imagesrcset = options.imagesrcset?.trim();
  const imagesizes = options.imagesizes?.trim();

  // Dynamic so the early-feed entry can import this module without pulling the
  // idle/zustand audit graph onto the pre-React path.
  void import("@/helpers/lcpPreloadAudit")
    .then(({ recordLcpPreloadTarget }) => {
      recordLcpPreloadTarget(
        imagesrcset ? parseSrcSetUrls(imagesrcset) : [src]
      );
    })
    .catch(() => undefined);

  // Feed LCP: one href, identical to the <img src>. A srcset preload fetches a
  // candidate the image may not use ("preloaded but not used").
  if (!imagesrcset) {
    if (dropOtherImagePreloads(src)) {
      return;
    }

    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.setAttribute("fetchpriority", "high");
    link.setAttribute("href", src);
    document.head.appendChild(link);
    return;
  }

  const nextUrls = [src, ...parseSrcSetUrls(imagesrcset)];
  const existing = Array.from(
    document.head.querySelectorAll('link[rel="preload"][as="image"]')
  ).find((element) =>
    hasOverlappingImagePreloadUrl(collectPreloadUrls(element), nextUrls)
  );

  if (existing) {
    return;
  }

  const link = document.createElement("link");
  link.rel = "preload";
  link.as = "image";
  link.setAttribute("fetchpriority", "high");
  link.setAttribute("imagesrcset", imagesrcset);

  if (imagesizes) {
    link.setAttribute("imagesizes", imagesizes);
  }

  document.head.appendChild(link);
};

export const preloadFeedAttachmentLcpImage = (
  mobileSrc: string,
  desktopSrc: string,
  options: ResolveFeedLcpPreloadOptions = {}
): void => {
  const preload = resolveFeedLcpPreload(mobileSrc, desktopSrc, options);
  preloadFeedLcpImage(preload.href);
};

export const preloadCoverLcpImage = (
  mobileSrc: string,
  desktopSrc: string
): void => {
  const preload = resolveCoverLcpPreload(mobileSrc, desktopSrc);
  preloadFeedLcpImage(preload.href, {
    imagesizes: preload.imagesizes,
    imagesrcset: preload.imagesrcset
  });
};

const prefetchedFeedImageUrls = new Set<string>();

/** Idle-warm a sharp feed image URL without competing with LCP preload. */
export const prefetchFeedImage = (src: string): void => {
  if (
    typeof window === "undefined" ||
    !src ||
    prefetchedFeedImageUrls.has(src)
  ) {
    return;
  }

  prefetchedFeedImageUrls.add(src);

  const image = new Image();
  image.decoding = "async";
  image.src = src;
};
