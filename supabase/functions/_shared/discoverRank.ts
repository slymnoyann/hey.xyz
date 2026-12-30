/**
 * Server-side Discover rank scan.
 *
 * The guest home ranks every root post and quote of the last 72 hours before it
 * paints its first card. Lens pages that window 50 posts at a time behind a
 * cursor, so the browser asked for six to ten pages one after another: on a
 * PageSpeed mobile run that chain alone held the first feed image back to 9.9s.
 * This module runs the same scan (same query, same filter, same window, same
 * page cap) next to the API and hands the browser every row in one response.
 * Ordering and filtering stay in the client's own code, so what the reader sees
 * does not change; only the round trips do.
 */
import { DISCOVER_RANK_QUERY } from "./discoverRankQuery.ts";

export const LENS_API_URL = "https://api.lens.xyz/graphql";
/** `CONTRACTS.app` in `src/data/contracts.ts`. */
export const HEY_APP_ADDRESS = "0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA";
/** `HIGHLIGHTS_WINDOW_MS` in `src/data/highlightsFeed.ts`. */
export const DISCOVER_WINDOW_MS = 72 * 60 * 60 * 1000;
/** `HIGHLIGHTS_RANK_PAGE_BATCH_COUNT` in `src/data/highlightsFeed.ts`. */
export const DISCOVER_RANK_PAGE_COUNT = 10;
/**
 * The scan reaches this far past the window. A cached answer is up to a minute
 * old and clocks drift, so the client's own cutoff must always fall inside what
 * was scanned; the client drops anything older itself.
 */
export const DISCOVER_WINDOW_MARGIN_MS = 10 * 60 * 1000;

export const DISCOVER_RANK_REQUEST = {
  filter: { apps: [HEY_APP_ADDRESS], postTypes: ["ROOT", "QUOTE"] },
  pageSize: "FIFTY"
} as const;

export interface DiscoverRankScan {
  /** False when a page failed: the client then runs its own scan instead. */
  complete: boolean;
  fetchedAt: number;
  /**
   * Set only when the page cap stopped the scan inside the window, as in the
   * client's chain; null when the window (or the feed) ended.
   */
  nextCursor: string | null;
  rankItems: unknown[];
}

interface RankPage {
  data?: {
    posts?: {
      items?: unknown[];
      pageInfo?: { next?: string | null };
    };
  };
}

export type PostRankPage = (
  variables: Record<string, unknown>
) => Promise<RankPage | null>;

export const postRankPageToLens: PostRankPage = async (variables) => {
  const response = await fetch(LENS_API_URL, {
    body: JSON.stringify({ query: DISCOVER_RANK_QUERY, variables }),
    headers: { "content-type": "application/json" },
    method: "POST"
  });

  return response.ok ? ((await response.json()) as RankPage) : null;
};

const timestampMs = (item: unknown): number => {
  const value = new Date(
    String((item as { timestamp?: unknown })?.timestamp ?? "")
  ).valueOf();

  return Number.isFinite(value) ? value : 0;
};

/**
 * Pages until the first post older than the window (plus margin), the last
 * page, or the page cap — the same stopping rules as the client's
 * `fetchHighlightsRankPagesPlain`. Older rows on the last page are kept; the
 * client filters by its own clock.
 */
export const scanDiscoverRank = async (
  postPage: PostRankPage = postRankPageToLens,
  nowMs = Date.now()
): Promise<DiscoverRankScan> => {
  const cutoffMs = nowMs - DISCOVER_WINDOW_MS - DISCOVER_WINDOW_MARGIN_MS;
  const rankItems: unknown[] = [];
  let cursor: string | undefined;
  let nextCursor: string | null = null;

  for (let page = 0; page < DISCOVER_RANK_PAGE_COUNT; page += 1) {
    let payload: RankPage | null = null;

    try {
      payload = await postPage({
        request: cursor
          ? { ...DISCOVER_RANK_REQUEST, cursor }
          : DISCOVER_RANK_REQUEST
      });
    } catch {
      payload = null;
    }

    const posts = payload?.data?.posts;

    if (!posts || !Array.isArray(posts.items)) {
      return { complete: false, fetchedAt: nowMs, nextCursor: null, rankItems };
    }

    const pageItems = posts.items.filter(
      (item) => (item as { __typename?: string })?.__typename === "Post"
    );
    rankItems.push(...pageItems);

    const next = posts.pageInfo?.next;

    if (
      !next ||
      pageItems.length === 0 ||
      pageItems.some((item) => timestampMs(item) < cutoffMs)
    ) {
      nextCursor = null;
      break;
    }

    nextCursor = next;
    cursor = next;
  }

  return { complete: true, fetchedAt: nowMs, nextCursor, rankItems };
};
