/** Runaway guard for the wrapped scan, across all four streams. */
export const LENS_WRAPPED_SCAN_CEILING = 10_000;

/** Liked items (newest first) whose likers are read to find the top supporter. */
export const LENS_WRAPPED_SUPPORTER_CEILING = 3_000;

/** Items per likers request: the Lens API allows ten top-level fields. */
export const LENS_WRAPPED_REACTION_BATCH = 10;

/** Likers requests in flight at once, beside the four post streams. */
export const LENS_WRAPPED_REACTION_WORKERS = 6;

/** A finished card is reused for this long on the same device. */
export const LENS_WRAPPED_CACHE_MS = 60 * 60_000;

/** Fewer authored items than this say nothing about a busiest day. */
export const LENS_WRAPPED_MIN_PATTERN_ITEMS = 5;

/** A word must turn up in at least this many items to be the top word. */
export const LENS_WRAPPED_MIN_WORD_ITEMS = 2;

export const LENS_WRAPPED_PATH = "/lens-wrapped";

/** The Lens cloud, recoloured for the dark card: animated, and one still frame. */
export const LENS_WRAPPED_CLOUD_ANIMATED = "/lens-wrapped/lens-cloud.webp";
export const LENS_WRAPPED_CLOUD_STILL = "/lens-wrapped/lens-cloud.png";
