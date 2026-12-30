export const TRANSLATE_RATE_LIMIT = 60;
/**
 * Cache-only reads never reach the provider, so they get their own, wider
 * bucket: a prefetch burst must not exhaust the budget the visible post needs.
 */
export const TRANSLATE_CACHE_ONLY_RATE_LIMIT = 240;
export const TRANSLATE_RATE_WINDOW_SECONDS = 60;

export const createMemoryRateLimiter = () => {
  const buckets = new Map();

  return (key, limit, windowSeconds) => {
    const now = Date.now();
    const windowMs = windowSeconds * 1000;
    const entry = buckets.get(key);

    if (!entry || now - entry.windowStart >= windowMs) {
      buckets.set(key, { hitCount: 1, windowStart: now });
      return true;
    }

    if (entry.hitCount >= limit) {
      return false;
    }

    entry.hitCount += 1;
    return true;
  };
};

export const hashRateLimitKeyPart = async (value) => {
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );

  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};
