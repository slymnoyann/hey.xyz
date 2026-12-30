interface FeedBodyHeightEntry {
  content: string;
  reservedHeight: number;
}

const FEED_BODY_HEIGHT_CACHE_LIMIT = 4000;
const feedBodyHeightCache = new Map<string, FeedBodyHeightEntry>();

export const clearFeedBodyHeightCache = (): void => {
  feedBodyHeightCache.clear();
};

export type FeedBodyHeightVariant = "original" | "translated";

const feedBodyHeightKey = (
  postId: string,
  locale: string,
  variant: FeedBodyHeightVariant
): string => `${postId}\u0000${locale}\u0001shell\u0001${variant}`;

export const readFeedBodyReservedHeight = (
  postId: string,
  locale: string,
  content: string,
  variant: FeedBodyHeightVariant
): number | undefined => {
  const entry = feedBodyHeightCache.get(
    feedBodyHeightKey(postId, locale, variant)
  );

  return entry && entry.content === content ? entry.reservedHeight : undefined;
};

export const writeFeedBodyReservedHeight = (
  postId: string,
  locale: string,
  content: string,
  reservedHeight: number,
  variant: FeedBodyHeightVariant
): void => {
  const key = feedBodyHeightKey(postId, locale, variant);
  const existing = feedBodyHeightCache.get(key);
  const mergedHeight =
    existing && existing.content === content
      ? Math.max(existing.reservedHeight, reservedHeight)
      : reservedHeight;

  if (feedBodyHeightCache.has(key)) {
    feedBodyHeightCache.delete(key);
  } else if (feedBodyHeightCache.size >= FEED_BODY_HEIGHT_CACHE_LIMIT) {
    const oldest = feedBodyHeightCache.keys().next().value;

    if (oldest !== undefined) {
      feedBodyHeightCache.delete(oldest);
    }
  }

  feedBodyHeightCache.set(key, { content, reservedHeight: mergedHeight });
};
