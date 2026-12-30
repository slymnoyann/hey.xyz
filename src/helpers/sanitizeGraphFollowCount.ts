/** Follow/following counts above this are treated as corrupt API/overflow values. */
const MAX_PLAUSIBLE_FOLLOW_COUNT = 100_000_000;

/**
 * Lens/graph stats occasionally return near-`uint64` garbage (≈ 2^64) when the
 * real following count is empty. Clamp those to 0 for display.
 */
const sanitizeGraphFollowCount = (value: unknown): number => {
  const count = typeof value === "number" ? value : Number(value);

  if (
    !Number.isFinite(count) ||
    count < 0 ||
    count > MAX_PLAUSIBLE_FOLLOW_COUNT
  ) {
    return 0;
  }

  return Math.floor(count);
};

export default sanitizeGraphFollowCount;
