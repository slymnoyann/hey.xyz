/**
 * Hover/press prefetch is only worth reusing while it is still recent. A post
 * warmed two minutes ago must not paint as if it were current, so every
 * prefetch records a deadline and the route reads it back before trusting the
 * shell or reading from cache.
 *
 * - `fresh`: a network prefetch landed inside the window — paint from cache.
 * - `stale`: we prefetched once and the window has passed — skip the shell and
 *   revalidate from the server before painting content.
 * - `unknown`: no prefetch was ever attempted (direct link, hard reload) — keep
 *   the default cache-and-network behaviour.
 */
export const INTENT_FRESHNESS_MS = 5000;

export type IntentFreshness = "fresh" | "stale" | "unknown";

const freshUntilByKey = new Map<string, number>();

const now = (): number =>
  typeof performance === "undefined" ? Date.now() : performance.now();

export const postIntentKey = (slug?: string | null): string | null =>
  slug ? `post:${slug}` : null;

export const accountIntentKey = (
  address?: string | null,
  localName?: string | null
): string | null => {
  if (localName) {
    return `account:u:${localName.toLowerCase()}`;
  }

  if (address) {
    return `account:a:${address.toLowerCase()}`;
  }

  return null;
};

export const groupIntentKey = (address?: string | null): string | null =>
  address ? `group:${address.toLowerCase()}` : null;

export const markIntentFresh = (
  key: string | null,
  ttlMs = INTENT_FRESHNESS_MS
): void => {
  if (!key) {
    return;
  }

  freshUntilByKey.set(key, now() + ttlMs);
};

export const getIntentFreshness = (key: string | null): IntentFreshness => {
  if (!key) {
    return "unknown";
  }

  const freshUntil = freshUntilByKey.get(key);

  if (freshUntil == null) {
    return "unknown";
  }

  return now() <= freshUntil ? "fresh" : "stale";
};

export const isIntentFresh = (key: string | null): boolean =>
  getIntentFreshness(key) === "fresh";

/**
 * A profile can be opened by username or by address. The prefetch knows both,
 * so mark both keys instead of guessing which URL the reader will follow.
 */
export const markAccountIntentFresh = (
  address?: string | null,
  localName?: string | null,
  ttlMs = INTENT_FRESHNESS_MS
): void => {
  markIntentFresh(accountIntentKey(address, localName), ttlMs);

  if (address) {
    markIntentFresh(accountIntentKey(address), ttlMs);
  }

  if (localName) {
    markIntentFresh(accountIntentKey(null, localName), ttlMs);
  }
};

export const forgetIntent = (key: string | null): void => {
  if (key) {
    freshUntilByKey.delete(key);
  }
};

export const resetIntentFreshness = (): void => {
  freshUntilByKey.clear();
};
