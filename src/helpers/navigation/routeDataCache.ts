import { INTENT_FRESHNESS_MS } from "@/helpers/navigation/intentFreshness";

/**
 * Route data warmed on hover lands in a page that has no idea a prefetch
 * happened. This cache is the handoff: the page calls its normal fetcher and,
 * if a warm entry is younger than the freshness window, it reuses that promise
 * instead of starting a second round trip.
 *
 * Entries are keyed by the exact request the page makes, so a warm result can
 * only be consumed by the request it was made for.
 */
interface WarmEntry {
  /** When the answer came; an open request never counts as too old. */
  at: number;
  promise: Promise<unknown>;
}

const warmEntries = new Map<string, WarmEntry>();

const now = (): number =>
  typeof performance === "undefined" ? Date.now() : performance.now();

export const withRouteDataCache = <T>(
  key: string,
  task: () => Promise<T>,
  ttlMs = INTENT_FRESHNESS_MS
): Promise<T> => {
  const entry = warmEntries.get(key);

  if (entry && now() - entry.at <= ttlMs) {
    return entry.promise as Promise<T>;
  }

  const promise = task().catch((error: unknown) => {
    // A failed warm must not poison the page's own request on mount.
    warmEntries.delete(key);
    throw error;
  });

  const started: WarmEntry = { at: Number.POSITIVE_INFINITY, promise };

  warmEntries.set(key, started);
  void promise.then(
    () => {
      started.at = now();
    },
    () => undefined
  );
  return promise;
};

export const isRouteDataWarm = (key: string): boolean => {
  const entry = warmEntries.get(key);
  return Boolean(entry && now() - entry.at <= INTENT_FRESHNESS_MS);
};

export const resetRouteDataCache = (): void => {
  warmEntries.clear();
};
