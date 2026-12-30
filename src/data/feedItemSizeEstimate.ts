import type { FeedViewportTier } from "@/helpers/mobileFeedPerformance";
import {
  isSpacerMarkdownBlock,
  sanitizeBlueskyNewlines
} from "@/helpers/prosekit/rehypePreserveEmptyParagraphs";

/**
 * Per-tier text metrics used to reserve a realistic `min-height` for feed post
 * bodies before async content settles. Keeping the reserved height close to the
 * final rendered height avoids scroll jumps when items mount or grow.
 */
interface FeedItemSizeModel {
  /** Single text line height for the post body. */
  textLinePx: number;
  /** Approximate characters that fit on one body line at this tier. */
  charsPerLine: number;
  /** Feed body clamps long text to {@link FEED_BODY_CLAMP_LINES} lines. */
  maxTextLines: number;
  /** Feed auto-translate control row + shell gap. */
  feedTranslationRowPx: number;
  /** "Show more" row appended when long body text is clamped. */
  showMorePx: number;
}

/** Visible lines before "show more" — the UI clamps with `max-h-[7lh]`. */
export const FEED_BODY_CLAMP_LINES = 7;

const DESKTOP_FEED_ITEM_SIZE_MODEL: FeedItemSizeModel = {
  charsPerLine: 72,
  feedTranslationRowPx: 18,
  maxTextLines: FEED_BODY_CLAMP_LINES,
  showMorePx: 26,
  textLinePx: 21
};

const TABLET_FEED_ITEM_SIZE_MODEL: FeedItemSizeModel = {
  charsPerLine: 68,
  feedTranslationRowPx: 18,
  maxTextLines: FEED_BODY_CLAMP_LINES,
  showMorePx: 26,
  textLinePx: 21
};

const MOBILE_FEED_ITEM_SIZE_MODEL: FeedItemSizeModel = {
  charsPerLine: 48,
  feedTranslationRowPx: 16,
  maxTextLines: FEED_BODY_CLAMP_LINES,
  showMorePx: 24,
  textLinePx: 21
};

const FEED_ITEM_SIZE_MODELS: Record<FeedViewportTier, FeedItemSizeModel> = {
  desktop: DESKTOP_FEED_ITEM_SIZE_MODEL,
  mobile: MOBILE_FEED_ITEM_SIZE_MODEL,
  tablet: TABLET_FEED_ITEM_SIZE_MODEL
};

/** Representative feed column width per tier (matches layout breakpoints). */
export { getFeedPostContentWidthPx } from "@/helpers/resolveFeedMediaFrame";

/** Legacy char gate still used by some height estimates; UI clamp uses line count. */
const FEED_TEXT_TRUNCATE_THRESHOLD = 450;

/** Reserved height for the feed attachment image mosaic frame. */
export { getFeedAttachmentImageFrameHeightPx } from "@/helpers/resolveFeedMediaFrame";

interface MarkdownVisualMetrics {
  lineCount: number;
  paragraphGapPx: number;
}

const countExtendedPictographs = (content: string): number => {
  const matches = content.match(/\p{Extended_Pictographic}/gu);

  return matches?.length ?? 0;
};

/** Collapse URLs/mentions so line estimates match rendered wrap, not raw length. */
const normalizeContentForLineEstimate = (content: string): string =>
  content
    .replace(/https?:\/\/\S+/gi, "…")
    .replace(/@\w{2,}/g, "@u")
    .replace(/:([a-z0-9_]{2,}):/gi, "🙂");

/**
 * Approximates Markup: `\n` is the next line; `\n\n` is one blank line.
 */
const estimateMarkdownVisualMetrics = (
  content: string,
  model: FeedItemSizeModel,
  applyFeedLineClamp: boolean
): MarkdownVisualMetrics => {
  if (!content.trim()) {
    return { lineCount: 0, paragraphGapPx: 0 };
  }

  const normalized = sanitizeBlueskyNewlines(
    normalizeContentForLineEstimate(content)
  );
  const lines = normalized.split("\n");

  const emojiCount = countExtendedPictographs(content);
  const effectiveCharsPerLine =
    emojiCount > 2
      ? Math.max(24, Math.floor(model.charsPerLine * 0.82))
      : model.charsPerLine;

  let lineCount = 0;

  for (const line of lines) {
    if (isSpacerMarkdownBlock(line) || !line.trim()) {
      lineCount += 1;
      continue;
    }

    lineCount += Math.max(
      1,
      Math.ceil(line.trim().length / effectiveCharsPerLine)
    );
  }

  lineCount = Math.max(lineCount, 1);

  if (applyFeedLineClamp) {
    lineCount = Math.min(lineCount, model.maxTextLines);
  }

  return {
    lineCount,
    paragraphGapPx: 0
  };
};

const estimateTextBlockHeightPx = (
  content: string,
  model: FeedItemSizeModel,
  applyFeedLineClamp = false
): number => {
  const metrics = estimateMarkdownVisualMetrics(
    content,
    model,
    applyFeedLineClamp || content.length > FEED_TEXT_TRUNCATE_THRESHOLD
  );

  return metrics.lineCount * model.textLinePx + metrics.paragraphGapPx;
};

/** True when feed body should use line-clamp + "show more" (visual lines, not chars). */
export const shouldTruncateFeedPostBody = (
  content: string,
  tier: FeedViewportTier = "desktop"
): boolean => {
  if (!content.trim()) {
    return false;
  }

  const model = FEED_ITEM_SIZE_MODELS[tier];
  // +1 buffer: estimates slightly over-count wraps; avoids "show more" on ~7-line posts.
  return (
    estimateMarkdownVisualMetrics(content, model, false).lineCount >
    model.maxTextLines + 1
  );
};

interface EstimateFeedBodyShellHeightOptions {
  reserveShowMoreRow?: boolean;
  /** False when the control sits on the context row, outside the body. */
  reserveTranslationRow?: boolean;
  truncateToFiveLines?: boolean;
}

/** Max markup block height when the feed body is clipped. */
export const getFeedClampedMarkupMaxHeightPx = (
  tier: FeedViewportTier
): number => {
  const model = FEED_ITEM_SIZE_MODELS[tier];
  // Exactly what `max-h-[7lh]` leaves: anything on top stayed as empty space
  // under "Show more", and moved the picture below it once.
  return model.maxTextLines * model.textLinePx;
};

/** Vertical space for the feed "show more" row beneath clamped body text. */
export const getFeedShowMoreRowPx = (tier: FeedViewportTier): number =>
  FEED_ITEM_SIZE_MODELS[tier].showMorePx;

/** `mt-3` above the OG card. */
const FEED_LINK_PREVIEW_RICH_MARGIN_PX = 12;
/** Open Graph 1200×630 cover at the desktop attachment column (577px). */
const FEED_LINK_PREVIEW_RICH_COVER_PX = Math.round((577 * 630) / 1200);
/** Title + description + footer block under the cover. */
const FEED_LINK_PREVIEW_RICH_META_PX = 124;

/** Reserved height for a pending/rich link preview, including `mt-3`. */
export const getFeedLinkPreviewRichHeightPx = (): number =>
  FEED_LINK_PREVIEW_RICH_MARGIN_PX +
  FEED_LINK_PREVIEW_RICH_COVER_PX +
  FEED_LINK_PREVIEW_RICH_META_PX;

export const estimateMarkupTextHeightPx = (
  content: string,
  tier: FeedViewportTier | null,
  truncateToFiveLines = false
): number => {
  if (!content.trim()) {
    return 0;
  }

  const resolvedTier: FeedViewportTier = tier ?? "desktop";
  const model = FEED_ITEM_SIZE_MODELS[resolvedTier];
  const height = estimateTextBlockHeightPx(
    content,
    model,
    truncateToFiveLines || content.length > FEED_TEXT_TRUNCATE_THRESHOLD
  );

  if (!truncateToFiveLines) {
    return height;
  }

  return Math.min(height, getFeedClampedMarkupMaxHeightPx(resolvedTier));
};

export const estimateFeedPostBodyShellHeightPx = (
  content: string,
  tier: FeedViewportTier,
  options: EstimateFeedBodyShellHeightOptions = {}
): number => {
  const model = FEED_ITEM_SIZE_MODELS[tier];
  const truncateToFiveLines = options.truncateToFiveLines ?? false;
  const translationRowPx =
    options.reserveTranslationRow === false ? 0 : model.feedTranslationRowPx;
  const showMoreReservePx =
    truncateToFiveLines && options.reserveShowMoreRow ? model.showMorePx : 0;
  const markupHeight = estimateMarkupTextHeightPx(
    content,
    tier,
    truncateToFiveLines
  );
  const shellHeight = translationRowPx + markupHeight + showMoreReservePx;

  if (!truncateToFiveLines) {
    return shellHeight;
  }

  const maxShellHeight =
    translationRowPx +
    getFeedClampedMarkupMaxHeightPx(tier) +
    showMoreReservePx;

  return Math.min(shellHeight, maxShellHeight);
};
