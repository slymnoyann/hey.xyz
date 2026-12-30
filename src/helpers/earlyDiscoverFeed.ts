import {
  FEED_LITE_FRAGMENT_ENABLED,
  HOME_FEED_POST_FILTER,
  LENS_API_URL
} from "@/data/constants";
import {
  getHighlightsWindowCutoffMs,
  HIGHLIGHTS_RANK_PAGE_BATCH_COUNT,
  HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT
} from "@/data/highlightsFeed";
import { Localstorage } from "@/data/storage";
import { compactGraphql } from "@/helpers/compactGraphql";
import { FEED_BOOTSTRAP_HYDRATE_QUERY } from "@/helpers/feedBootstrapQueries";
import {
  preloadFeedAttachmentLcpImage,
  resolveFeedLcpDesktopCssWidthPx,
  resolveFeedLcpPreload
} from "@/helpers/feedLcpImage";
import { fetchHighlightsRankPagesPlain } from "@/helpers/fetchHighlightsRankPagesPlain";
import getPostData from "@/helpers/getPostData";
import { orderHighlightsRankPostIds } from "@/helpers/highlightsRankPosts";
import lensFetch from "@/helpers/lensFetch";
import { isRepost } from "@/helpers/postHelpers";
import { resolvePostLcpImage } from "@/helpers/resolvePostLcpImage";
import { resolvePreparedLcpPost } from "@/helpers/resolvePreparedLcpPost";
import { readServerDiscoverRank } from "@/helpers/serverDiscoverRank";
import { warmLinkPreviewLcp } from "@/helpers/warmLinkPreviewLcp";
import type { AnyPostFragment } from "@/indexer/generated";

export const HEY_EARLY_DISCOVER_EVENT = "hey-early-discover-feed";

export interface EarlyDiscoverFeedResult {
  fetchedAt: number;
  hydratePosts: AnyPostFragment[];
  lcp?: {
    desktopSrc: string;
    imagesizes: string;
    imagesrcset: string;
    mobileSrc: string;
    postId: string;
  };
  orderedIds: string[];
}

declare global {
  interface Window {
    __heyEarlyDiscoverFeed?: EarlyDiscoverFeedResult | null;
    __heyEarlyDiscoverFeedPromise?: Promise<EarlyDiscoverFeedResult | null>;
    __heyFeedBootstrap?: {
      fetchedAt: number;
      nextCursor: string | null;
      posts: AnyPostFragment[];
      rankItems: unknown[];
    };
    /** Settles with the inline script's fallback; null when it was not needed. */
    __heyFeedBootstrapPromise?: Promise<unknown>;
  }
}

/** Opt-in via env; default on so guest Discover gets early LCP unless disabled. */
export const isEarlyDiscoverFeedEnabled = (): boolean =>
  import.meta.env.VITE_EARLY_DISCOVER_FEED !== "false";

const buildRankRequest = (): Record<string, unknown> => ({
  filter: {
    ...HOME_FEED_POST_FILTER,
    // String literals keep indexer/generated (Apollo) out of the early-feed graph.
    postTypes: ["ROOT", "QUOTE"]
  },
  pageSize: "FIFTY"
});

const hydratePostsByIds = async (
  ids: string[],
  signal?: AbortSignal
): Promise<AnyPostFragment[]> => {
  if (ids.length === 0) {
    return [];
  }

  try {
    const response = await lensFetch(LENS_API_URL, {
      body: JSON.stringify({
        query: compactGraphql(FEED_BOOTSTRAP_HYDRATE_QUERY),
        variables: {
          request: { filter: { posts: ids }, pageSize: "TEN" }
        }
      }),
      credentials: "omit",
      headers: { "content-type": "application/json" },
      method: "POST",
      signal
    });

    if (!response.ok) {
      return [];
    }

    const payload = (await response.json()) as {
      data?: { posts?: { items?: AnyPostFragment[] } };
    };
    const items = payload.data?.posts?.items;

    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
};

/** Matches HEY_DISCOVER_MAX_AGE_SECONDS plus the edge cache lifetime. */
const EMBEDDED_FEED_MAX_AGE_MS = 40 * 60_000;

/**
 * The ranked first page the server put in the document
 * (public/og/discoverFeed.inc.php). The feed refetches on its usual schedule,
 * so this only replaces the requests that would delay the first paint.
 */
const readEmbeddedFeed = (): Pick<
  EarlyDiscoverFeedResult,
  "hydratePosts" | "orderedIds"
> | null => {
  const source = document.getElementById("__HEY_DISCOVER_FEED__")?.textContent;

  if (!source) {
    return null;
  }

  try {
    const feed = JSON.parse(source) as Partial<EarlyDiscoverFeedResult>;

    return Array.isArray(feed.hydratePosts) &&
      feed.hydratePosts.length > 0 &&
      Array.isArray(feed.orderedIds) &&
      Date.now() - Number(feed.fetchedAt) < EMBEDDED_FEED_MAX_AGE_MS
      ? { hydratePosts: feed.hydratePosts, orderedIds: feed.orderedIds }
      : null;
  } catch {
    return null;
  }
};

const publish = (result: EarlyDiscoverFeedResult): void => {
  window.__heyEarlyDiscoverFeed = result;
  window.dispatchEvent(new Event(HEY_EARLY_DISCOVER_EVENT));
};

/** The browser's own cursor chain: inline page 1, then the remaining pages. */
const scanRankWindowInBrowser = async (
  cutoffMs: number,
  signal?: AbortSignal
): Promise<Parameters<typeof orderHighlightsRankPostIds>[0]> => {
  const booted = window.__heyFeedBootstrap;
  const hasBootRank =
    Array.isArray(booted?.rankItems) && booted.rankItems.length > 0;

  // Wait briefly for inline page-1 bootstrap so we can continue its cursor.
  if (!hasBootRank) {
    await Promise.race([
      window.__heyFeedBootstrapPromise ?? null,
      new Promise<void>((resolve) => {
        const done = () => {
          window.removeEventListener("hey-feed-bootstrap", done);
          resolve();
        };
        window.addEventListener("hey-feed-bootstrap", done);
        if (window.__heyFeedBootstrap?.rankItems?.length) {
          done();
        }
      }),
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, 2500);
      })
    ]);
  }

  const boot = window.__heyFeedBootstrap;
  const bootRank = (boot?.rankItems ?? []) as Parameters<
    typeof orderHighlightsRankPostIds
  >[0];

  const remaining = await fetchHighlightsRankPagesPlain(buildRankRequest(), {
    newerThanTimestampMs: cutoffMs,
    pageCount: bootRank.length
      ? HIGHLIGHTS_RANK_PAGE_BATCH_COUNT - 1
      : HIGHLIGHTS_RANK_PAGE_BATCH_COUNT,
    signal,
    startCursor: boot?.nextCursor ?? null
  });

  const rankPosts = bootRank.length
    ? ([...bootRank, ...remaining.posts] as typeof bootRank)
    : remaining.posts;

  return rankPosts;
};

/** Rank the window and fetch the first viewport's posts. */
const rankAndHydrate = async (
  signal?: AbortSignal
): Promise<Pick<
  EarlyDiscoverFeedResult,
  "hydratePosts" | "orderedIds"
> | null> => {
  const cutoffMs = getHighlightsWindowCutoffMs();
  // One response with the whole window, scanned next to the API; null when it
  // is missing or doubtful, and then the cursor chain below runs as before.
  const serverRankPosts = await readServerDiscoverRank(cutoffMs);
  const rankPosts =
    serverRankPosts?.posts ?? (await scanRankWindowInBrowser(cutoffMs, signal));

  if (!rankPosts.length) {
    return null;
  }

  const orderedIds = orderHighlightsRankPostIds(rankPosts, {
    cutoffMs
  });
  const viewportIds = orderedIds.slice(0, HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT);
  const hydratePosts = await hydratePostsByIds(viewportIds, signal);

  if (!hydratePosts.length) {
    return null;
  }

  const byId = new Map(
    hydratePosts.map((post) => [String(post.id), post] as const)
  );
  const orderedHydrated = viewportIds
    .map((id) => byId.get(id))
    .filter((post): post is AnyPostFragment => Boolean(post));

  return { hydratePosts: orderedHydrated, orderedIds };
};

/**
 * Rank → order → hydrate viewport → LCP preload, before React mounts.
 * Uses the same TS helpers the feed paint path uses (no algorithm copy).
 */
export const runEarlyDiscoverFeed = async (
  signal?: AbortSignal
): Promise<EarlyDiscoverFeedResult | null> => {
  if (typeof window === "undefined") {
    return null;
  }

  if (!FEED_LITE_FRAGMENT_ENABLED || !isEarlyDiscoverFeedEnabled()) {
    return null;
  }

  if (window.location.pathname !== "/") {
    return null;
  }

  try {
    const authRaw = localStorage.getItem(Localstorage.AuthStore);
    if (
      authRaw?.includes('"accessToken"') &&
      !authRaw.includes('"accessToken":null')
    ) {
      return null;
    }
  } catch {
    //
  }

  const feed = readEmbeddedFeed() ?? (await rankAndHydrate(signal));

  if (!feed) {
    return null;
  }

  const { hydratePosts: orderedHydrated, orderedIds } = feed;
  const lcpPost = resolvePreparedLcpPost(orderedHydrated);
  let lcp: EarlyDiscoverFeedResult["lcp"];

  if (lcpPost) {
    const sources = resolvePostLcpImage(lcpPost);

    if (sources?.kind === "image") {
      const target = isRepost(lcpPost) ? lcpPost.repostOf : lcpPost;
      const postData = target ? getPostData(target.metadata) : null;
      const primaryAsset =
        postData?.asset?.type === "Image"
          ? postData.asset
          : postData?.attachments?.find((item) => item.type === "Image");
      const desktopCssWidthPx = resolveFeedLcpDesktopCssWidthPx({
        height: primaryAsset?.height,
        width: primaryAsset?.width
      });
      const preload = resolveFeedLcpPreload(
        sources.mobileSrc,
        sources.desktopSrc,
        { desktopCssWidthPx }
      );
      preloadFeedAttachmentLcpImage(sources.mobileSrc, sources.desktopSrc, {
        desktopCssWidthPx
      });
      lcp = {
        desktopSrc: sources.desktopSrc,
        imagesizes: preload.imagesizes,
        imagesrcset: preload.imagesrcset,
        mobileSrc: sources.mobileSrc,
        postId: String(lcpPost.id)
      };
    } else if (sources?.kind === "link-preview") {
      const warmed = await warmLinkPreviewLcp(sources.linkPreviewUrl, signal);

      if (warmed) {
        lcp = {
          desktopSrc: warmed.thumbnailUrl,
          imagesizes: "",
          imagesrcset: "",
          mobileSrc: warmed.thumbnailUrl,
          postId: String(lcpPost.id)
        };
      }
    }
  }

  const result: EarlyDiscoverFeedResult = {
    fetchedAt: Date.now(),
    hydratePosts: orderedHydrated,
    lcp,
    orderedIds
  };

  publish(result);
  return result;
};

export const startEarlyDiscoverFeed =
  (): Promise<EarlyDiscoverFeedResult | null> => {
    if (typeof window === "undefined") {
      return Promise.resolve(null);
    }

    if (window.__heyEarlyDiscoverFeedPromise) {
      return window.__heyEarlyDiscoverFeedPromise;
    }

    window.__heyEarlyDiscoverFeedPromise = runEarlyDiscoverFeed(
      AbortSignal.timeout(12_000)
    ).catch(() => null);

    return window.__heyEarlyDiscoverFeedPromise;
  };

export const readEarlyDiscoverFeed = (): EarlyDiscoverFeedResult | null =>
  typeof window === "undefined"
    ? null
    : (window.__heyEarlyDiscoverFeed ?? null);
