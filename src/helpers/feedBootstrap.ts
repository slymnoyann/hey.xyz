import {
  FEED_LITE_FRAGMENT_ENABLED,
  HOME_FEED_POST_FILTER,
  LENS_API_URL
} from "@/data/constants";
import { compactGraphql } from "@/helpers/compactGraphql";
import {
  FEED_BOOTSTRAP_HYDRATE_QUERY,
  FEED_BOOTSTRAP_RANK_QUERY
} from "@/helpers/feedBootstrapQueries";
import lensFetch from "@/helpers/lensFetch";
import {
  collectFreshPostStatIdsFromGraphqlData,
  markPostActionStatsFresh
} from "@/helpers/postActionFreshness";
import type {
  AnyPostFragment,
  HighlightsRankPostFragment,
  PostsRequest
} from "@/indexer/generated";
import { PageSize, PostType } from "@/indexer/generated";

/**
 * Starts the Discover feed fetch before React exists.
 *
 * Measured problem: the guest home spends ~6.5s downloading and evaluating the
 * bundle before any feed query is sent, then another ~4s scanning rank pages and
 * hydrating the first rows. Nothing paints until both finish (~10.6s), so the
 * page is a skeleton for ten seconds even though the API answers in one RTT.
 *
 * This runs from the entry chunk — the first script to execute — so the two
 * requests overlap the remaining JS instead of queueing behind it. The result is
 * handed to `useHighlightsPostsBatch` as the first rank page. The hook still
 * loads the rest of the ~500 root posts and quotes and scores that whole set
 * before the first cards paint.
 *
 * Failure is silent by design: any error, timeout, or unexpected shape leaves the
 * result `null` and the hook falls back to its existing path, which is what every
 * other route does anyway.
 */

/** Fired when guest Discover posts are ready, from the inline script or this module. */
export const HEY_FEED_BOOTSTRAP_EVENT = "hey-feed-bootstrap";

const BOOTSTRAP_TIMEOUT_MS = 8000;
/** Rows the first frame needs; the rest streams in later. */
const BOOTSTRAP_HYDRATE_COUNT = 10;
/** The inline handoff is only trusted inside the feed's own stale window. */
const INLINE_BOOTSTRAP_MAX_AGE_MS = 60_000;

export interface FeedBootstrap {
  fetchedAt: number;
  /** Cursor for rank pages 2–10. Null when the first page is the whole window. */
  nextCursor: string | null;
  /** Full cards for the raw first page. The feed order is scored later. */
  posts: AnyPostFragment[];
  /** Raw rank rows; ordering stays in `orderHighlightsRankPostIds`. */
  rankItems: HighlightsRankPostFragment[];
}

const bootstrapRequest: PostsRequest = {
  filter: {
    ...HOME_FEED_POST_FILTER,
    postTypes: [PostType.Root, PostType.Quote]
  },
  pageSize: PageSize.Fifty
};

let bootstrapPromise: Promise<FeedBootstrap | null> | null = null;
let bootstrapResult: FeedBootstrap | null = null;
let started = false;

const publishFeedBootstrap = (result: FeedBootstrap): void => {
  bootstrapResult = result;

  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(HEY_FEED_BOOTSTRAP_EVENT));
};

interface GraphqlEnvelope<T> {
  data?: T;
  errors?: { message?: string }[];
}

const postQuery = async <T>(
  query: string,
  variables: Record<string, unknown>,
  signal: AbortSignal
): Promise<T | null> => {
  try {
    const response = await lensFetch(LENS_API_URL, {
      body: JSON.stringify({ query: compactGraphql(query), variables }),
      credentials: "omit",
      headers: { "content-type": "application/json" },
      method: "POST",
      signal
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as GraphqlEnvelope<T>;

    if (!payload.data || payload.errors?.length) {
      return null;
    }

    return payload.data;
  } catch {
    return null;
  }
};

const readItems = (
  data: { posts?: { items?: unknown[] } } | null
): unknown[] => {
  const items = data?.posts?.items;

  return Array.isArray(items) ? items : [];
};

const readNextCursor = (
  data: { posts?: { pageInfo?: { next?: unknown } } } | null
): string | null => {
  const next = data?.posts?.pageInfo?.next;

  return typeof next === "string" && next.length > 0 ? next : null;
};

const isPostItem = (item: unknown): item is HighlightsRankPostFragment =>
  typeof item === "object" &&
  item !== null &&
  (item as { __typename?: string }).__typename === "Post";

const fetchBootstrap = async (): Promise<FeedBootstrap | null> => {
  const signal = AbortSignal.timeout(BOOTSTRAP_TIMEOUT_MS);

  const rankData = await postQuery<{
    posts?: { items?: unknown[]; pageInfo?: { next?: unknown } };
  }>(FEED_BOOTSTRAP_RANK_QUERY, { request: bootstrapRequest }, signal);
  const rankItems = readItems(rankData).filter(isPostItem);

  if (rankItems.length === 0) {
    return null;
  }

  const ids = rankItems
    .map((item) => String(item.id))
    .filter(Boolean)
    .slice(0, BOOTSTRAP_HYDRATE_COUNT);

  if (ids.length === 0) {
    return null;
  }

  const hydrateData = await postQuery<{ posts?: { items?: unknown[] } }>(
    FEED_BOOTSTRAP_HYDRATE_QUERY,
    { request: { filter: { posts: ids }, pageSize: PageSize.Ten } },
    signal
  );

  const posts = readItems(hydrateData).filter(
    (item): item is AnyPostFragment =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as { id?: unknown }).id === "string"
  );

  if (posts.length === 0) {
    return null;
  }

  const result: FeedBootstrap = {
    fetchedAt: Date.now(),
    nextCursor: readNextCursor(rankData),
    posts,
    rankItems
  };

  const freshIds = collectFreshPostStatIdsFromGraphqlData({
    posts: { items: posts }
  });
  if (freshIds.length > 0) {
    markPostActionStatsFresh(freshIds, result.fetchedAt);
  }

  publishFeedBootstrap(result);

  return result;
};

/**
 * Fire-and-forget. Safe to call twice; the second call reuses the first request.
 *
 * `hasSession` skips signed-in readers, whose default tab is not Discover — their
 * feed would ignore this payload entirely.
 */
export const startFeedBootstrap = ({
  hasSession
}: {
  hasSession: boolean;
}): void => {
  if (started || typeof window === "undefined") {
    return;
  }

  started = true;

  if (hasSession || window.location.pathname !== "/") {
    return;
  }

  // Discover is the guest default only while the lite fragment set is on; the
  // heavy document would make this payload larger for no benefit.
  if (!FEED_LITE_FRAGMENT_ENABLED) {
    return;
  }

  // The inline script in index.html sends the same rank + hydrate pair before
  // any bundle runs. Starting a second copy here sent both queries twice on
  // every guest home load; wait for the inline one instead. If it fails the
  // hook takes its normal path, as it does for any missing bootstrap.
  const inlinePromise = window.__heyFeedBootstrapPromise;

  if (inlinePromise && typeof inlinePromise.then === "function") {
    bootstrapPromise = inlinePromise.then(
      () => readInlineBootstrap(),
      () => null
    );
    return;
  }

  bootstrapPromise = fetchBootstrap();
};

export const readFeedBootstrapResult = (): FeedBootstrap | null =>
  bootstrapResult;

/** Posts from the inline handoff or the module fetch, whichever is ready. */
export const readAvailableFeedBootstrapPosts = (): AnyPostFragment[] | null => {
  const inline = readInlineBootstrap();

  if (inline) {
    return inline.posts;
  }

  return bootstrapResult?.posts ?? null;
};

/**
 * Reads the inline bootstrap the HTML carried, if it finished.
 *
 * The inline script is the earliest possible start (~0.3s, before any bundle
 * module exists); the module-level fetch below is the fallback for builds without
 * the plugin, so both paths hand the hook the same shape.
 */
const readInlineBootstrap = (): FeedBootstrap | null => {
  if (typeof window === "undefined") {
    return null;
  }

  const candidate = (window as { __heyFeedBootstrap?: unknown })
    .__heyFeedBootstrap as Partial<FeedBootstrap> | undefined;

  if (
    !candidate ||
    typeof candidate.fetchedAt !== "number" ||
    !Array.isArray(candidate.posts) ||
    candidate.posts.length === 0 ||
    !Array.isArray(candidate.rankItems)
  ) {
    return null;
  }

  // A bootstrap older than the feed's own stale window is not worth trusting.
  if (Date.now() - candidate.fetchedAt > INLINE_BOOTSTRAP_MAX_AGE_MS) {
    return null;
  }

  const resolved: FeedBootstrap = {
    fetchedAt: candidate.fetchedAt,
    nextCursor:
      typeof candidate.nextCursor === "string" &&
      candidate.nextCursor.length > 0
        ? candidate.nextCursor
        : null,
    posts: candidate.posts as AnyPostFragment[],
    rankItems: candidate.rankItems as HighlightsRankPostFragment[]
  };
  const freshIds = collectFreshPostStatIdsFromGraphqlData({
    posts: { items: resolved.posts }
  });
  if (freshIds.length > 0) {
    markPostActionStatsFresh(freshIds, resolved.fetchedAt);
  }

  return resolved;
};

/** Resolves to `null` when no bootstrap was started or it failed. */
export const readFeedBootstrap = async (): Promise<FeedBootstrap | null> => {
  const inline = readInlineBootstrap();

  if (inline) {
    bootstrapResult = inline;
    return inline;
  }

  return bootstrapPromise ?? bootstrapResult;
};

/** Test seam: forget the memoised request so a test can start it again. */
export const resetFeedBootstrapForTests = (): void => {
  bootstrapPromise = null;
  bootstrapResult = null;
  started = false;
};
