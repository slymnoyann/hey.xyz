const MAX_SANE_POST_STAT_COUNT = 10_000_000;

/**
 * Sentinels the indexer has emitted for an unknown count. The uint64 ceiling is
 * written as `2 ** 64` because the decimal literal is not representable as a
 * double and would silently round to this same value.
 */
const KNOWN_INVALID_STAT_VALUES = new Set<number>([
  -1,
  2_147_483_647,
  4_294_967_295,
  Number.MAX_SAFE_INTEGER,
  2 ** 64
]);

export const sanitizePostStatCount = (
  value: number | null | undefined
): number => {
  if (value == null) {
    return 0;
  }

  const count = Number(value);

  if (!Number.isFinite(count) || KNOWN_INVALID_STAT_VALUES.has(count)) {
    return 0;
  }

  if (count < 0 || count > MAX_SANE_POST_STAT_COUNT) {
    return 0;
  }

  return Math.floor(count);
};

export const adjustPostStatCount = (
  current: number | null | undefined,
  delta: number
): number => {
  return sanitizePostStatCount(sanitizePostStatCount(current) + delta);
};

/**
 * Bookmark aggregates are often 0 (private lists) even when the viewer
 * has bookmarked. Floor the badge to 1 in that case, matching reaction
 * reconciliation.
 */
export const reconcileBookmarkCountWithStatus = (
  count: number | null | undefined,
  hasBookmarked: boolean
): number => {
  const sanitized = sanitizePostStatCount(count);

  if (hasBookmarked && sanitized < 1) {
    return 1;
  }

  return sanitized;
};

/**
 * When the viewer has already commented on a post (confirmed on-chain or
 * optimistic), the aggregate can still lag at 0. Floor the badge to 1 so an
 * active comment icon never renders without a count.
 */
export const reconcileCommentCountWithStatus = (
  count: number | null | undefined,
  hasCommented: boolean
): number => {
  const sanitized = sanitizePostStatCount(count);

  if (hasCommented && sanitized < 1) {
    return 1;
  }

  return sanitized;
};
