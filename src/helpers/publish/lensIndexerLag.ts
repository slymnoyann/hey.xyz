import { LENS_API_URL } from "@/data/constants";
import lensFetch from "@/helpers/lensFetch";

/**
 * How far the Lens indexer is behind the chain, measured as the age of the
 * newest post it has indexed anywhere. The network posts every minute, so a
 * newest post older than LENS_INDEXER_LAGGING_MS means the indexer has
 * stalled — then no wait length makes a fresh post show up, and the app says
 * so instead of polling every two seconds into a "timed out" error.
 */
export const LENS_INDEXER_LAGGING_MS = 10 * 60_000;
const CACHE_MS = 60_000;
const REQUEST_TIMEOUT_MS = 5_000;

const NEWEST_POSTS_QUERY = `query HeyIndexerLag {
  posts(request: { pageSize: TEN }) {
    items {
      ... on Post { timestamp }
      ... on Repost { timestamp }
    }
  }
}`;

let cached: { at: number; lagMs: number | null } | null = null;
let inFlight: Promise<number | null> | null = null;

/** Parses the newest timestamp out of the response; null when unreadable. */
export const newestIndexedTimestampMs = (payload: unknown): number | null => {
  const items = (
    payload as {
      data?: { posts?: { items?: Array<{ timestamp?: string } | null> } };
    }
  )?.data?.posts?.items;

  if (!Array.isArray(items)) {
    return null;
  }

  let newest: number | null = null;

  for (const item of items) {
    const at = item?.timestamp ? Date.parse(item.timestamp) : Number.NaN;

    if (Number.isFinite(at) && (newest === null || at > newest)) {
      newest = at;
    }
  }

  return newest;
};

/** Indexer lag in ms, or null when it could not be measured. Cached 60s. */
export const fetchLensIndexerLagMs = (
  now: () => number = Date.now
): Promise<number | null> => {
  if (cached && now() - cached.at < CACHE_MS) {
    return Promise.resolve(cached.lagMs);
  }

  inFlight ??= (async () => {
    try {
      const response = await lensFetch(LENS_API_URL, {
        body: JSON.stringify({ query: NEWEST_POSTS_QUERY }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      });
      const newest = response.ok
        ? newestIndexedTimestampMs(await response.json())
        : null;
      const lagMs = newest === null ? null : Math.max(0, now() - newest);
      cached = { at: now(), lagMs };

      return lagMs;
    } catch {
      return null;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
};

export const isLensIndexerLagging = (lagMs: number | null): boolean =>
  lagMs !== null && lagMs >= LENS_INDEXER_LAGGING_MS;

export const resetLensIndexerLagCacheForTests = (): void => {
  cached = null;
  inFlight = null;
};
