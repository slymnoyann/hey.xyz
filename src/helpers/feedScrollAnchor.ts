import { isFeedPostAnchorPositionRestored } from "@/helpers/feedScrollRestore";
import {
  isFeedAnchorExpired,
  ScrollStateRepository
} from "@/helpers/scroll/ScrollStateRepository";

const ANCHOR_V = 3 as const;

const ANCHOR_SUPPORTED_FEED_KEY_PATTERNS = [
  /^home-feed-/,
  /^window-feed:home/,
  /^window-feed:bookmarks/,
  /^window-feed:search-/,
  /^window-feed:profile-/,
  /^window-feed:group-/
] as const;

const isAnchorSupportedFeedKey = (virtuaCacheKey: string): boolean =>
  ANCHOR_SUPPORTED_FEED_KEY_PATTERNS.some((pattern) =>
    pattern.test(virtuaCacheKey)
  );

export interface ParsedFeedScrollAnchor {
  scrollY: number;
  postId?: string;
  topOffsetPx?: number;
  capturedAt?: number;
  /** Set once a back navigation used it; it is not used a second time. */
  restoredAt?: number;
}

type FeedAnchorV3 = ParsedFeedScrollAnchor & { v: typeof ANCHOR_V };

const parseFeedScrollAnchor = (
  raw: string | null
): ParsedFeedScrollAnchor | null => {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<FeedAnchorV3>;

    if (parsed?.v === ANCHOR_V && typeof parsed.scrollY === "number") {
      return {
        capturedAt: parsed.capturedAt,
        postId: parsed.postId,
        restoredAt:
          typeof parsed.restoredAt === "number" ? parsed.restoredAt : undefined,
        scrollY: parsed.scrollY,
        topOffsetPx:
          typeof parsed.topOffsetPx === "number"
            ? parsed.topOffsetPx
            : undefined
      };
    }
  } catch {
    //
  }

  return null;
};

const writeAnchor = (
  virtuaCacheKey: string,
  anchor: ParsedFeedScrollAnchor
): void => {
  if (!isAnchorSupportedFeedKey(virtuaCacheKey)) {
    return;
  }

  const body: FeedAnchorV3 = {
    ...anchor,
    capturedAt: anchor.capturedAt ?? Date.now(),
    v: ANCHOR_V
  };

  ScrollStateRepository.write(
    "feed-anchor",
    virtuaCacheKey,
    JSON.stringify(body)
  );
};

export const persistFeedScrollAnchorSnapshot = (
  virtuaCacheKey: string,
  payload: ParsedFeedScrollAnchor
): void => {
  const existing = readPendingPopFeedScrollAnchor(virtuaCacheKey);

  if (
    existing &&
    existing.scrollY > payload.scrollY + FEED_SCROLL_RESTORE_TOLERANCE_PX &&
    payload.scrollY <= FEED_SCROLL_RESTORE_TOLERANCE_PX
  ) {
    return;
  }

  writeAnchor(virtuaCacheKey, payload);
};

const readParsedFeedScrollAnchor = (
  virtuaCacheKey: string
): ParsedFeedScrollAnchor | null =>
  parseFeedScrollAnchor(
    ScrollStateRepository.read("feed-anchor", virtuaCacheKey)
  );

/** The saved place a back navigation still has to return to, if any. */
export const readPendingPopFeedScrollAnchor = (
  virtuaCacheKey: string
): ParsedFeedScrollAnchor | null => {
  const parsed = readParsedFeedScrollAnchor(virtuaCacheKey);

  if (
    !parsed ||
    parsed.restoredAt != null ||
    isFeedAnchorExpired(parsed.capturedAt)
  ) {
    return null;
  }

  return parsed;
};

export const FEED_SCROLL_RESTORE_TOLERANCE_PX = 50;

export const isFeedScrollWithinRestoreTolerance = (
  currentScrollTop: number,
  targetScrollY: number,
  tolerancePx = FEED_SCROLL_RESTORE_TOLERANCE_PX
): boolean => Math.abs(currentScrollTop - targetScrollY) <= tolerancePx;

export const hasPendingPopFeedScrollAnchor = (
  virtuaCacheKey: string
): boolean => readPendingPopFeedScrollAnchor(virtuaCacheKey) != null;

/**
 * Any stored feed whose cache key passes `matchesCacheKey` still has an
 * unrestored anchor. Lets the layout arbiter defer POP to the feed's own
 * restore without knowing which feed key is mounted.
 */
export const hasPendingPopFeedScrollAnchorMatching = (
  matchesCacheKey: (virtuaCacheKey: string) => boolean
): boolean =>
  ScrollStateRepository.listKeys("feed-anchor").some(
    (virtuaCacheKey) =>
      matchesCacheKey(virtuaCacheKey) &&
      hasPendingPopFeedScrollAnchor(virtuaCacheKey)
  );

export const isPopFeedScrollAnchorVisuallyRestored = (
  anchor: ParsedFeedScrollAnchor,
  colEl: HTMLElement | null
): boolean => {
  const currentScrollTop = colEl?.scrollTop ?? 0;

  if (isFeedScrollWithinRestoreTolerance(currentScrollTop, anchor.scrollY)) {
    return true;
  }

  if (anchor.postId && typeof anchor.topOffsetPx === "number") {
    return isFeedPostAnchorPositionRestored({
      colEl,
      containerEl: colEl,
      postId: anchor.postId,
      targetTopOffsetPx: anchor.topOffsetPx
    });
  }

  return false;
};

export const shouldAbandonPendingPopFeedScrollAnchor = (
  anchor: ParsedFeedScrollAnchor,
  currentScrollTop: number
): boolean =>
  currentScrollTop > anchor.scrollY + FEED_SCROLL_RESTORE_TOLERANCE_PX * 2;

export const markFeedScrollAnchorRestored = (virtuaCacheKey: string): void => {
  const parsed = readParsedFeedScrollAnchor(virtuaCacheKey);

  if (parsed) {
    writeAnchor(virtuaCacheKey, { ...parsed, restoredAt: Date.now() });
  }
};

export const removeFeedScrollAnchor = (virtuaCacheKey: string): void => {
  ScrollStateRepository.remove("feed-anchor", virtuaCacheKey);
};
