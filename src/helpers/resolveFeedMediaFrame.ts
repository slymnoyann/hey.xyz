import { getMosaicAspect } from "@/helpers/attachmentGridLayout";
import type { FeedViewportTier } from "@/helpers/mobileFeedPerformance";
import { roundFeedLayoutPx } from "@/helpers/roundFeedLayoutPx";
import { sanitizeMediaDimension } from "@/helpers/sanitizeMediaDimension";

export type FeedMediaFrameDensity = "feed" | "quoted" | "quotedNested";

const FEED_MEDIA_MIN_ASPECT_RATIO = 0.5;
/** Wide banners (HP rank cards, ticker strips, panoramas) hug height instead of tall letterboxes. */
const FEED_MEDIA_MAX_ASPECT_RATIO = 12;
/** Shared image mosaic max height (desktop/tablet/mobile). */
const FEED_ATTACHMENT_FRAME_MAX_HEIGHT_PX = 400;
/** Portrait-friendly single-image max height when dimensions are missing. */
const FEED_MOBILE_SINGLE_IMAGE_MAX_HEIGHT_PX = 400;
/** 16:9 at the desktop attachment column (~577px) without shrinking width. */
const FEED_VIDEO_FRAME_MAX_HEIGHT_PX = 325;
const FEED_POST_HORIZONTAL_PADDING_PX = 40;
/** PostAvatar `size-11` + `gap-x-3`. Matches `md:w-[calc(100%-55px)]`. */
const FEED_POST_AVATAR_COLUMN_PX = 55;
/** QuotedPost `p-4` inset inside the nested quote card. */
const QUOTE_CARD_HORIZONTAL_PADDING_PX = 32;
/** Quoted single image — same height cap as feed so screenshots are not cropped. */
const FEED_QUOTED_MEDIA_MAX_HEIGHT_PX = 400;
/** Quote media when the parent post already shows an image/video. */
const FEED_QUOTED_NESTED_MEDIA_MAX_HEIGHT_PX = 280;

const FEED_COLUMN_WIDTH_BY_TIER: Record<FeedViewportTier, number> = {
  desktop: 672,
  mobile: 390,
  tablet: 672
};

/** Matches `MOBILE_MAX_WIDTH_QUERY` — full-bleed feed column below `md`. */
const MOBILE_FEED_COLUMN_MAX_PX = 743;
/** `md:px-5` + collapsed rail (52) + `gap-x-8` before the 796px feed lock. */
const TABLET_FEED_CHROME_PX = 40 + 52 + 32;
/** Layout locks the feed column at `min-[796px]:w-[672px]`. */
const TABLET_FEED_COLUMN_LOCK_MIN_VIEWPORT_PX = 796;

const isCompactFeedTier = (tier: FeedViewportTier): boolean =>
  tier === "mobile" || tier === "tablet";

const DEFAULT_LANDSCAPE_ASPECT_WIDTH = 16;
const DEFAULT_LANDSCAPE_ASPECT_HEIGHT = 9;
const DEFAULT_VIDEO_ASPECT_WIDTH = 16;
const DEFAULT_VIDEO_ASPECT_HEIGHT = 9;
const DEFAULT_QUOTED_ASPECT_WIDTH = 16;
const DEFAULT_QUOTED_ASPECT_HEIGHT = 9;

interface ResolveFeedMediaFrameInput {
  width?: number | null;
  height?: number | null;
  tier: FeedViewportTier;
  imageCount?: number;
  isFeedSingleImage?: boolean;
  mediaType?: "image" | "video";
  density?: FeedMediaFrameDensity;
  /** Live viewport — used so virtua height matches a wide mobile/tablet pane. */
  viewportWidthPx?: number | null;
}

interface FeedMediaFrame {
  aspectRatio: number;
  aspectWidth: number;
  aspectHeight: number;
  fillsColumn: boolean;
  frameHeightPx: number;
  frameWidthPx: number;
  maxHeightPx: number;
  maxWidthPx: number;
}

export const isQuotedMediaDensity = (
  density?: FeedMediaFrameDensity
): boolean => density === "quoted" || density === "quotedNested";

const resolveFeedColumnWidthPx = (
  tier: FeedViewportTier,
  viewportWidthPx?: number | null
): number => {
  const assumed = FEED_COLUMN_WIDTH_BY_TIER[tier];

  if (viewportWidthPx == null || !Number.isFinite(viewportWidthPx)) {
    return assumed;
  }

  if (tier === "mobile" && viewportWidthPx <= MOBILE_FEED_COLUMN_MAX_PX) {
    return Math.max(0, viewportWidthPx);
  }

  if (tier === "tablet" && viewportWidthPx >= 744 && viewportWidthPx <= 1023) {
    if (viewportWidthPx >= TABLET_FEED_COLUMN_LOCK_MIN_VIEWPORT_PX) {
      return FEED_COLUMN_WIDTH_BY_TIER.desktop;
    }

    return Math.max(0, viewportWidthPx - TABLET_FEED_CHROME_PX);
  }

  return assumed;
};

export const getFeedPostContentWidthPx = (
  tier: FeedViewportTier,
  viewportWidthPx?: number | null
): number =>
  Math.max(
    0,
    resolveFeedColumnWidthPx(tier, viewportWidthPx) -
      FEED_POST_HORIZONTAL_PADDING_PX
  );

/** Body column beside the avatar — the width Attachments actually paints into. */
export const getFeedAttachmentColumnWidthPx = (
  tier: FeedViewportTier,
  viewportWidthPx?: number | null
): number =>
  Math.max(
    0,
    getFeedPostContentWidthPx(tier, viewportWidthPx) -
      FEED_POST_AVATAR_COLUMN_PX
  );

const getFrameMaxWidthPx = (
  tier: FeedViewportTier,
  density?: FeedMediaFrameDensity,
  viewportWidthPx?: number | null
): number => {
  const columnWidth = getFeedAttachmentColumnWidthPx(tier, viewportWidthPx);
  const quoteInset = isQuotedMediaDensity(density)
    ? QUOTE_CARD_HORIZONTAL_PADDING_PX
    : 0;

  return Math.max(0, columnWidth - quoteInset);
};

const clampAspectRatio = (ratio: number): number =>
  Math.min(
    FEED_MEDIA_MAX_ASPECT_RATIO,
    Math.max(FEED_MEDIA_MIN_ASPECT_RATIO, ratio)
  );

const resolveDensityMaxHeightPx = (
  density: FeedMediaFrameDensity | undefined,
  feedMaxHeightPx: number
): number => {
  if (density === "quotedNested") {
    return FEED_QUOTED_NESTED_MEDIA_MAX_HEIGHT_PX;
  }

  if (density === "quoted") {
    return FEED_QUOTED_MEDIA_MAX_HEIGHT_PX;
  }

  return feedMaxHeightPx;
};

const resolveFrameSize = ({
  aspectRatio,
  fillWidth,
  maxHeightPx,
  maxWidthPx
}: {
  aspectRatio: number;
  fillWidth: boolean;
  maxHeightPx: number;
  maxWidthPx: number;
}): { frameHeightPx: number; frameWidthPx: number } => {
  if (fillWidth) {
    const frameWidthPx = roundFeedLayoutPx(maxWidthPx);
    const frameHeightPx = roundFeedLayoutPx(
      Math.min(maxHeightPx, frameWidthPx / aspectRatio)
    );

    return { frameHeightPx, frameWidthPx };
  }

  const naturalHeightPx = maxWidthPx / aspectRatio;

  if (naturalHeightPx <= maxHeightPx) {
    return {
      frameHeightPx: roundFeedLayoutPx(naturalHeightPx),
      frameWidthPx: roundFeedLayoutPx(maxWidthPx)
    };
  }

  const frameHeightPx = roundFeedLayoutPx(maxHeightPx);
  const frameWidthPx = roundFeedLayoutPx(
    Math.min(maxWidthPx, frameHeightPx * aspectRatio)
  );

  return { frameHeightPx, frameWidthPx };
};

const resolveFallbackAspect = (
  input: ResolveFeedMediaFrameInput
): { aspectHeight: number; aspectWidth: number; maxHeightPx: number } => {
  const {
    density,
    imageCount = 1,
    isFeedSingleImage = false,
    mediaType = "image",
    tier
  } = input;

  if (isQuotedMediaDensity(density)) {
    const quotedMaxHeightPx = resolveDensityMaxHeightPx(
      density,
      mediaType === "video"
        ? FEED_VIDEO_FRAME_MAX_HEIGHT_PX
        : FEED_ATTACHMENT_FRAME_MAX_HEIGHT_PX
    );

    if (mediaType !== "video" && isFeedSingleImage && imageCount === 1) {
      return {
        aspectHeight: DEFAULT_LANDSCAPE_ASPECT_HEIGHT,
        aspectWidth: DEFAULT_LANDSCAPE_ASPECT_WIDTH,
        maxHeightPx: quotedMaxHeightPx
      };
    }

    return {
      aspectHeight: DEFAULT_QUOTED_ASPECT_HEIGHT,
      aspectWidth: DEFAULT_QUOTED_ASPECT_WIDTH,
      maxHeightPx: quotedMaxHeightPx
    };
  }

  if (mediaType === "video") {
    return {
      aspectHeight: DEFAULT_VIDEO_ASPECT_HEIGHT,
      aspectWidth: DEFAULT_VIDEO_ASPECT_WIDTH,
      maxHeightPx: FEED_VIDEO_FRAME_MAX_HEIGHT_PX
    };
  }

  // Unknown single images reserve a full-width 16:9 slot. The photo stays
  // hidden until its real ratio arrives, so this box is a shimmer, not a
  // letterboxed picture.
  if (isFeedSingleImage && imageCount === 1) {
    return {
      aspectHeight: DEFAULT_LANDSCAPE_ASPECT_HEIGHT,
      aspectWidth: DEFAULT_LANDSCAPE_ASPECT_WIDTH,
      maxHeightPx:
        tier === "mobile"
          ? FEED_MOBILE_SINGLE_IMAGE_MAX_HEIGHT_PX
          : FEED_ATTACHMENT_FRAME_MAX_HEIGHT_PX
    };
  }

  return {
    aspectHeight: DEFAULT_LANDSCAPE_ASPECT_HEIGHT,
    aspectWidth: DEFAULT_LANDSCAPE_ASPECT_WIDTH,
    maxHeightPx: FEED_ATTACHMENT_FRAME_MAX_HEIGHT_PX
  };
};

export const resolveFeedMediaFrame = (
  input: ResolveFeedMediaFrameInput
): FeedMediaFrame => {
  const density = input.density ?? "feed";
  const imageCount = input.imageCount ?? 1;
  const isImageMosaic =
    (input.mediaType ?? "image") === "image" && imageCount > 1;
  const isVideo = (input.mediaType ?? "image") === "video";
  const fillWidth = isImageMosaic;
  const maxWidthPx = getFrameMaxWidthPx(
    input.tier,
    density,
    input.viewportWidthPx
  );

  // Multi-image mosaics fill the attachment slot. Sizing from the first
  // photo's aspect left empty width and a hole in the 5-up grid.
  if (isImageMosaic) {
    const { aspectHeight, aspectWidth } = getMosaicAspect(imageCount);
    const aspectRatio = aspectWidth / aspectHeight;
    const maxHeightPx = resolveDensityMaxHeightPx(
      density,
      FEED_ATTACHMENT_FRAME_MAX_HEIGHT_PX
    );
    const { frameHeightPx, frameWidthPx } = resolveFrameSize({
      aspectRatio,
      fillWidth,
      maxHeightPx,
      maxWidthPx
    });

    return {
      aspectHeight,
      aspectRatio,
      aspectWidth,
      fillsColumn: fillWidth,
      frameHeightPx,
      frameWidthPx,
      maxHeightPx,
      maxWidthPx
    };
  }

  const fallback = resolveFallbackAspect({ ...input, density });
  const sanitizedWidth = sanitizeMediaDimension(input.width);
  const sanitizedHeight = sanitizeMediaDimension(input.height);

  let aspectWidth = fallback.aspectWidth;
  let aspectHeight = fallback.aspectHeight;
  let maxHeightPx = fallback.maxHeightPx;

  if (sanitizedWidth && sanitizedHeight) {
    const rawRatio = sanitizedWidth / sanitizedHeight;
    const clampedRatio = clampAspectRatio(rawRatio);
    // Keep portrait ratios (previously forced to 1:1 → gray side bars).
    aspectWidth = clampedRatio;
    aspectHeight = 1;
    maxHeightPx = resolveDensityMaxHeightPx(
      density,
      input.mediaType === "video"
        ? FEED_VIDEO_FRAME_MAX_HEIGHT_PX
        : FEED_ATTACHMENT_FRAME_MAX_HEIGHT_PX
    );
  }

  const aspectRatio = aspectWidth / aspectHeight;
  // Only truly landscape videos (3:2 / 16:9) fill the full column width; square
  // (1:1) and portrait videos hug their own ratio so they never sit inside wide pillarboxes.
  const fillsColumn = fillWidth || (isVideo && aspectRatio >= 1.5);
  const { frameHeightPx, frameWidthPx } = resolveFrameSize({
    aspectRatio,
    fillWidth: fillsColumn,
    maxHeightPx,
    maxWidthPx
  });

  return {
    aspectHeight,
    aspectRatio,
    aspectWidth,
    fillsColumn,
    frameHeightPx,
    frameWidthPx,
    maxHeightPx,
    maxWidthPx
  };
};

export const getFeedAttachmentImageFrameHeightPx = (
  tier: FeedViewportTier,
  imageCount = 1,
  dimensions?: { width?: number | null; height?: number | null },
  density: FeedMediaFrameDensity = "feed",
  viewportWidthPx?: number | null
): number =>
  resolveFeedMediaFrame({
    density,
    height: dimensions?.height,
    imageCount,
    isFeedSingleImage: imageCount === 1,
    mediaType: "image",
    tier,
    viewportWidthPx,
    width: dimensions?.width
  }).frameHeightPx;

export const getFeedVideoFrameHeightPx = (
  tier: FeedViewportTier,
  dimensions?: { width?: number | null; height?: number | null },
  density: FeedMediaFrameDensity = "feed",
  viewportWidthPx?: number | null
): number =>
  resolveFeedMediaFrame({
    density,
    height: dimensions?.height,
    mediaType: "video",
    tier,
    viewportWidthPx,
    width: dimensions?.width
  }).frameHeightPx;

export const getFeedMediaFrameFillClass = (
  frame: Pick<FeedMediaFrame, "fillsColumn" | "frameWidthPx" | "maxWidthPx">,
  tier: FeedViewportTier
): string => {
  if (isCompactFeedTier(tier) && frame.fillsColumn) {
    return "w-full";
  }

  return frame.frameWidthPx >= frame.maxWidthPx ? "w-full" : "";
};

export const getFeedMediaFrameStyle = (
  frame: Pick<
    FeedMediaFrame,
    | "aspectRatio"
    | "fillsColumn"
    | "frameHeightPx"
    | "frameWidthPx"
    | "maxHeightPx"
    | "maxWidthPx"
  >,
  tier: FeedViewportTier
): {
  aspectRatio: string;
  maxHeight?: string;
  minWidth?: string;
  width: string;
} => {
  const aspectRatio = `${frame.frameWidthPx} / ${frame.frameHeightPx}`;

  // Desktop keeps the 672px-column cap so 984/1004 layouts do not stretch media.
  if (!isCompactFeedTier(tier)) {
    return {
      aspectRatio,
      width: `${frame.frameWidthPx}px`
    };
  }

  // Mosaic / quote / landscape video: fill the live attachment column.
  if (frame.fillsColumn) {
    return {
      aspectRatio,
      maxHeight: `${frame.maxHeightPx}px`,
      minWidth: "100%",
      width: "100%"
    };
  }

  // Single image/portrait video: fill the live column, then shrink width when
  // the height cap would overflow (same desktop square/portrait behavior).
  const widthFromHeightCap = roundFeedLayoutPx(
    frame.maxHeightPx * frame.aspectRatio
  );

  return {
    aspectRatio,
    width: `min(100%, ${widthFromHeightCap}px)`
  };
};
