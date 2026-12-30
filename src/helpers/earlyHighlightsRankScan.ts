import { HOME_FEED_POST_FILTER, LENS_API_URL } from "@/data/constants";
import {
  getHighlightsWindowCutoffMs,
  HIGHLIGHTS_RANK_PAGE_BATCH_COUNT,
  HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT
} from "@/data/highlightsFeed";
import { Localstorage } from "@/data/storage";
import { compactGraphql } from "@/helpers/compactGraphql";
import { dedupeById } from "@/helpers/dedupeById";
import { putEarlyPostResponse } from "@/helpers/earlyPostResponses";
import { readEarlySession } from "@/helpers/earlySession";
import { FEED_BOOTSTRAP_HYDRATE_QUERY } from "@/helpers/feedBootstrapQueries";
import { fetchHighlightsRankPagesPlain } from "@/helpers/fetchHighlightsRankPagesPlain";
import {
  type HighlightsRankPost,
  orderHighlightsRankPostIds
} from "@/helpers/highlightsRankPosts";
import {
  readServerDiscoverRank,
  SERVER_DISCOVER_RANK_MAX_AGE_MS,
  startServerDiscoverRank
} from "@/helpers/serverDiscoverRank";

/**
 * Signed-in Discover: start the rank scan before React mounts.
 *
 * The guest early path (`earlyDiscoverFeed`) also hydrates and paints, which a
 * signed-in viewer cannot use: its unauthenticated posts carry viewer fields
 * (`hasUpvoted`, `isFollowedByMe`, …) that would be wrong. The rank scan is
 * different — its posts are only read for ids and scores to build the order.
 * The first screen's posts are then asked for with the viewer's session, and
 * `earlyPostLink` hands the answer to the same Apollo query once React runs.
 *
 * Measured on mobile (375px, signed in): the Apollo chain started at ~790 ms
 * and ran six sequential pages to ~2.5 s, so LCP landed at ~2.9 s. On real
 * phones React boots later still, which is exactly the time this overlaps.
 *
 * Never touches React or Apollo (enforced by check-early-feed-graph).
 */
export interface EarlyHighlightsRankScan {
  fetchedAt: number;
  nextCursor: string | null;
  rankPosts: HighlightsRankPost[];
}

/**
 * The server may answer with a scan of two minutes ago. Held to the feed's own
 * one-minute refetch interval, such an answer was waited for and then thrown
 * away, and the member paid for up to ten round trips more.
 */
export const isEarlyScanUsable = (
  scan: EarlyHighlightsRankScan | null
): scan is EarlyHighlightsRankScan =>
  scan !== null &&
  scan.rankPosts.length > 0 &&
  Date.now() - scan.fetchedAt < SERVER_DISCOVER_RANK_MAX_AGE_MS;

interface BootstrapRankPage {
  fetchedAt: number;
  nextCursor: string | null;
  rankItems: unknown[];
}

declare global {
  interface Window {
    __heyEarlyHighlightsRankScanPromise?: Promise<EarlyHighlightsRankScan | null>;
    /** Page 1 of the inline bootstrap, published before its hydrate request. */
    __heyFeedBootstrapRank?: BootstrapRankPage;
  }
}

const BOOTSTRAP_WAIT_MS = 2500;
const SCAN_TIMEOUT_MS = 12_000;

const buildRankRequest = (): Record<string, unknown> => ({
  filter: {
    ...HOME_FEED_POST_FILTER,
    // String literals keep indexer/generated (Apollo) out of the early-feed graph.
    postTypes: ["ROOT", "QUOTE"]
  },
  pageSize: "FIFTY"
});

const hasSignedInSession = (): boolean => {
  try {
    const authRaw = localStorage.getItem(Localstorage.AuthStore);

    return Boolean(
      authRaw?.includes('"accessToken"') &&
        !authRaw.includes('"accessToken":null')
    );
  } catch {
    return false;
  }
};

/** Mirrors what Home will open on: the `?tab=` query wins, else Discover. */
const opensOnDiscover = (): boolean => {
  try {
    const queryTab = new URLSearchParams(window.location.search)
      .get("tab")
      ?.toLowerCase();

    if (queryTab) {
      return queryTab === "highlights";
    }

    // The stored tab is reset to Discover on every load (useHomeTabStore).
    return true;
  } catch {
    return false;
  }
};

/** Page 1 from the inline bootstrap: the rank-only event, or the full handoff. */
const readBootstrapRankPage = (): BootstrapRankPage | null => {
  const early = window.__heyFeedBootstrapRank;

  if (early && Array.isArray(early.rankItems) && early.rankItems.length > 0) {
    return early;
  }

  const full = window.__heyFeedBootstrap;

  if (full && Array.isArray(full.rankItems) && full.rankItems.length > 0) {
    return {
      fetchedAt: full.fetchedAt,
      nextCursor: full.nextCursor,
      rankItems: full.rankItems
    };
  }

  return null;
};

const BOOTSTRAP_EVENTS = ["hey-feed-bootstrap-rank", "hey-feed-bootstrap"];

const waitForBootstrapRankPage = async (): Promise<void> => {
  const bootstrap = window.__heyFeedBootstrapPromise;

  // Nothing was started, so no event will come: a document drawn for a guest.
  if (readBootstrapRankPage() || !bootstrap) {
    return;
  }

  await Promise.race([
    bootstrap,
    new Promise<void>((resolve) => {
      const done = () => {
        for (const name of BOOTSTRAP_EVENTS) {
          window.removeEventListener(name, done);
        }
        resolve();
      };

      for (const name of BOOTSTRAP_EVENTS) {
        window.addEventListener(name, done);
      }
    }),
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, BOOTSTRAP_WAIT_MS);
    })
  ]);
};

const runEarlyHighlightsRankScan =
  async (): Promise<EarlyHighlightsRankScan | null> => {
    // The whole window in one response when the server scan is there; the
    // cursor chain below otherwise, exactly as before.
    startServerDiscoverRank();
    const server = await readServerDiscoverRank(getHighlightsWindowCutoffMs());

    if (server) {
      return {
        fetchedAt: server.fetchedAt,
        nextCursor: server.nextCursor,
        rankPosts: server.posts
      };
    }

    await waitForBootstrapRankPage();

    const boot = readBootstrapRankPage();
    const bootRank = (boot?.rankItems ?? []) as HighlightsRankPost[];
    const hasBootRank = bootRank.length > 0 && Boolean(boot?.nextCursor);

    try {
      // Same split as `rankDiscoverFeed`: continue the bootstrap cursor for the
      // remaining pages, or scan the whole window when there is no bootstrap.
      const scan = await fetchHighlightsRankPagesPlain(buildRankRequest(), {
        newerThanTimestampMs: getHighlightsWindowCutoffMs(),
        pageCount: hasBootRank
          ? HIGHLIGHTS_RANK_PAGE_BATCH_COUNT - 1
          : HIGHLIGHTS_RANK_PAGE_BATCH_COUNT,
        signal: AbortSignal.timeout(SCAN_TIMEOUT_MS),
        startCursor: hasBootRank ? (boot?.nextCursor ?? null) : null
      });

      if (!scan.complete) {
        return null;
      }

      return {
        fetchedAt: Date.now(),
        nextCursor: scan.nextCursor,
        rankPosts: hasBootRank
          ? dedupeById([...bootRank, ...scan.posts])
          : scan.posts
      };
    } catch {
      return null;
    }
  };

/**
 * The first screen's posts, as `hydrateHighlightsPostsByIds` will ask for them.
 * Waiting for React to ask cost a member one more round trip after the scan.
 */
const askForFirstScreen = async (
  scan: EarlyHighlightsRankScan | null
): Promise<void> => {
  const session = await readEarlySession();
  const posts = scan
    ? orderHighlightsRankPostIds(scan.rankPosts).slice(
        0,
        HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT
      )
    : [];

  if (!session?.accessToken || posts.length === 0) {
    return;
  }

  const operationName = "PostsHighlightsFeedLite";
  const request = { filter: { posts }, pageSize: "TEN" };
  const response = fetch(LENS_API_URL, {
    body: JSON.stringify({
      operationName,
      query: compactGraphql(FEED_BOOTSTRAP_HYDRATE_QUERY),
      variables: { request }
    }),
    headers: {
      "content-type": "application/json",
      "X-Access-Token": session.accessToken
    },
    method: "POST",
    signal: AbortSignal.timeout(SCAN_TIMEOUT_MS)
  })
    .then((result) => (result.ok ? result.json() : null))
    .catch(() => null);

  putEarlyPostResponse(operationName, request, session, response);
};

export const startEarlyHighlightsRankScan = (): void => {
  if (
    typeof window === "undefined" ||
    window.__heyEarlyHighlightsRankScanPromise ||
    window.location.pathname !== "/" ||
    !hasSignedInSession() ||
    !opensOnDiscover()
  ) {
    return;
  }

  window.__heyEarlyHighlightsRankScanPromise = runEarlyHighlightsRankScan()
    .then(async (scan) => {
      // Handed over before the scan is, or the app would ask again itself.
      await askForFirstScreen(scan).catch(() => undefined);
      return scan;
    })
    .catch(() => null);
};

/**
 * Hands the early scan to the first Discover rank of the session, once. Later
 * ranks (refetch, soft refresh) go through Apollo as before.
 */
export const consumeEarlyHighlightsRankScan =
  (): Promise<EarlyHighlightsRankScan | null> | null => {
    if (typeof window === "undefined") {
      return null;
    }

    const pending = window.__heyEarlyHighlightsRankScanPromise ?? null;

    window.__heyEarlyHighlightsRankScanPromise = undefined;
    return pending;
  };
