import { dedupeById } from "@/helpers/dedupeById";
import {
  getHighlightsRankPostTimestampMs,
  type HighlightsRankPost
} from "@/helpers/highlightsRankPosts";

/**
 * The Discover rank window scanned next to the API (`discover-rank` Edge
 * function), started by the inline script in `index.html` while the HTML is
 * still parsing.
 *
 * The browser used to page the 48-hour window itself, 50 posts per request and
 * each request waiting for the previous cursor: six to ten round trips before
 * the first card could be ranked. The server answers with every row at once.
 * The rows are the same rows the browser would have fetched and they are
 * ranked by the same client code, so the feed reads the same; any doubt about
 * the answer (missing, partial, old, malformed) returns null and the caller
 * runs its own scan exactly as before.
 */
export interface ServerDiscoverRankScan {
  complete: boolean;
  fetchedAt: number;
  nextCursor?: string | null;
  rankItems: unknown[];
}

export interface AcceptedServerDiscoverRank {
  fetchedAt: number;
  /** Where the client's own paging would continue; null at the window end. */
  nextCursor: string | null;
  posts: HighlightsRankPost[];
}

declare global {
  interface Window {
    __heyDiscoverRankPromise?: Promise<ServerDiscoverRankScan | null>;
  }
}

/** How long a caller waits for the server scan before scanning itself. */
export const SERVER_DISCOVER_RANK_WAIT_MS = 4000;
/** Older than this, the snapshot is no longer what the reader would load now. */
export const SERVER_DISCOVER_RANK_MAX_AGE_MS = 3 * 60_000;
/** Clock skew tolerated between the server's timestamp and this device. */
const MAX_FUTURE_SKEW_MS = 5 * 60_000;

const isRankPost = (item: unknown): item is HighlightsRankPost =>
  Boolean(item) &&
  typeof item === "object" &&
  (item as { __typename?: unknown }).__typename === "Post" &&
  typeof (item as { id?: unknown }).id === "string";

/** Validated rows inside the window, or null when the client must scan itself. */
export const acceptServerDiscoverRank = (
  scan: ServerDiscoverRankScan | null | undefined,
  cutoffMs: number,
  nowMs = Date.now()
): AcceptedServerDiscoverRank | null => {
  if (
    !scan ||
    scan.complete !== true ||
    !Array.isArray(scan.rankItems) ||
    typeof scan.fetchedAt !== "number"
  ) {
    return null;
  }

  const ageMs = nowMs - scan.fetchedAt;

  if (ageMs > SERVER_DISCOVER_RANK_MAX_AGE_MS || ageMs < -MAX_FUTURE_SKEW_MS) {
    return null;
  }

  const posts = scan.rankItems
    .filter(isRankPost)
    .filter((post) => getHighlightsRankPostTimestampMs(post) >= cutoffMs);

  return posts.length > 0
    ? {
        fetchedAt: scan.fetchedAt,
        nextCursor:
          typeof scan.nextCursor === "string" ? scan.nextCursor : null,
        posts: dedupeById(posts)
      }
    : null;
};

/**
 * Asks for the scan when the document did not: one drawn for a guest carries
 * the guest's feed instead, and a member can get it when the `hey_auth` cookie
 * is gone but the session is not. The address is on the inline script's tag.
 */
export const startServerDiscoverRank = (): void => {
  const url = document
    .querySelector("script[data-rank-url]")
    ?.getAttribute("data-rank-url");

  if (!url || window.__heyDiscoverRankPromise) {
    return;
  }

  window.__heyDiscoverRankPromise = fetch(url, { credentials: "omit" })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);
};

export const readServerDiscoverRank = async (
  cutoffMs: number,
  waitMs = SERVER_DISCOVER_RANK_WAIT_MS
): Promise<AcceptedServerDiscoverRank | null> => {
  if (typeof window === "undefined" || !window.__heyDiscoverRankPromise) {
    return null;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const scan = await Promise.race([
      window.__heyDiscoverRankPromise.catch(() => null),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), waitMs);
      })
    ]);

    return acceptServerDiscoverRank(scan, cutoffMs);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
};
