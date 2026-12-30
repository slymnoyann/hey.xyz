import { TABLET_MIN_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";

export const REELS_OPEN_DURATION_MS = 240;
export const REELS_OPEN_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
export const REELS_OPEN_IGNORE_POINTER_MS = 480;

export interface MediaLightboxOpenOrigin {
  borderRadius: string;
  height: number;
  left: number;
  posterUrl?: string | null;
  top: number;
  width: number;
}

export interface ActivateVideoPayload {
  currentTime: number;
  origin?: MediaLightboxOpenOrigin | null;
}

interface Rect {
  height: number;
  left: number;
  top: number;
  width: number;
}

export const captureMediaLightboxOrigin = (
  element: HTMLElement | null | undefined,
  posterUrl?: string | null
): MediaLightboxOpenOrigin | null => {
  if (!element) {
    return null;
  }

  const rect = element.getBoundingClientRect();

  if (rect.width < 8 || rect.height < 8) {
    return null;
  }

  return {
    borderRadius: window.getComputedStyle(element).borderRadius || "0px",
    height: rect.height,
    left: rect.left,
    posterUrl: posterUrl ?? null,
    top: rect.top,
    width: rect.width
  };
};

const getReelsMediaTargetRect = (origin: MediaLightboxOpenOrigin): Rect => {
  const viewport = window.visualViewport;
  const viewportWidth = viewport?.width ?? window.innerWidth;
  const viewportHeight = viewport?.height ?? window.innerHeight;
  const offsetLeft = viewport?.offsetLeft ?? 0;
  const offsetTop = viewport?.offsetTop ?? 0;
  const rem =
    Number.parseFloat(
      window.getComputedStyle(document.documentElement).fontSize
    ) || 16;
  const isMedium = window.matchMedia(TABLET_MIN_WIDTH_QUERY).matches;
  const isLarge = window.matchMedia("(min-width: 1024px)").matches;
  const aspect = origin.width / Math.max(origin.height, 1);
  const isLandscape = aspect > 1.15;
  const verticalInset = isLarge ? 20 : isMedium ? 16 : 0;
  const stageHeight = Math.max(viewportHeight - verticalInset * 2, 1);
  const columnWidth = isMedium
    ? isLandscape
      ? Math.min(viewportWidth * 0.84, (isLarge ? 54 : 44) * rem)
      : Math.min(viewportWidth, (isLarge ? 32 : 28) * rem)
    : viewportWidth;
  // The slide paints its media with `object-contain` inside the floating stage
  // card, so the morph lands on that exact rect without jumping.
  let width = columnWidth;
  let height = width / aspect;

  if (height > stageHeight) {
    height = stageHeight;
    width = height * aspect;
  }

  return {
    height,
    left: offsetLeft + (viewportWidth - width) / 2,
    top: offsetTop + verticalInset + (stageHeight - height) / 2,
    width
  };
};

export const getReelsOpenTargetRadius = (): string =>
  window.matchMedia(TABLET_MIN_WIDTH_QUERY).matches ? "0.875rem" : "0px";

export const getReelsOpenMediaFrame = (origin: MediaLightboxOpenOrigin) => {
  const target = getReelsMediaTargetRect(origin);
  const scaleX = origin.width / Math.max(target.width, 1);
  const scaleY = origin.height / Math.max(target.height, 1);

  return {
    fromTransform: `translate(${origin.left - target.left}px, ${origin.top - target.top}px) scale(${scaleX}, ${scaleY})`,
    height: target.height,
    left: target.left,
    top: target.top,
    width: target.width
  };
};
