import { useApolloClient } from "@apollo/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  getHighlightsWindowCutoffMs,
  HIGHLIGHTS_RANK_PAGE_BATCH_COUNT,
  HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT,
  HIGHLIGHTS_WINDOW_MS
} from "@/data/highlightsFeed";
import { dedupeById } from "@/helpers/dedupeById";
import {
  isEarlyDiscoverFeedEnabled,
  readEarlyDiscoverFeed,
  startEarlyDiscoverFeed
} from "@/helpers/earlyDiscoverFeed";
import {
  consumeEarlyHighlightsRankScan,
  isEarlyScanUsable
} from "@/helpers/earlyHighlightsRankScan";
import { type FeedBootstrap, readFeedBootstrap } from "@/helpers/feedBootstrap";
import { fetchHighlightsGroupMembership } from "@/helpers/fetchHighlightsGroupMembership";
import { fetchHighlightsRankPageBatch } from "@/helpers/fetchHighlightsRankPageBatch";
import { readCachedHighlightsGroupAddresses } from "@/helpers/highlightsGroupMembershipCache";
import {
  HIGHLIGHTS_HYDRATED_POSTS_QUERY_KEY,
  readHighlightsHydratedPostsById,
  resolveOrderedHydratedPosts,
  writeHighlightsHydratedPosts
} from "@/helpers/highlightsHydratedPostsCache";
import {
  loadNextRankedPosts,
  withoutMissingHead
} from "@/helpers/highlightsPager";
import {
  collectHighlightsMembershipGroupAddresses,
  type HighlightsRankPost,
  orderHighlightsRankPostIds
} from "@/helpers/highlightsRankPosts";
import { hydrateHighlightsPostsByIds } from "@/helpers/hydrateHighlightsPostsByIds";
import { preloadPreparedDiscoverLcp } from "@/helpers/preloadPreparedDiscoverLcp";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import type { AnyPostFragment, PostsRequest } from "@/indexer/generated";
import { PageSize } from "@/indexer/generated";

const HIGHLIGHTS_POSTS_BATCH_STALE_MS = 60_000;
const EMPTY_HIGHLIGHTS_POSTS: AnyPostFragment[] = [];
const EMPTY_ORDERED_IDS: string[] = [];
/** Keeps the membership lookup off the first image's download window. */
const MEMBERSHIP_LOOKUP_DELAY_MS = 2_000;
/** Pause after a failed page, so a dropped connection is not hammered. */
const HYDRATE_RETRY_PAUSE_MS = 2_000;
const NO_IDS: ReadonlySet<string> = new Set();

interface HighlightsPostsBatchResult {
  orderedIds: string[];
  posts: AnyPostFragment[];
}

interface UseHighlightsPostsBatchOptions {
  /** When false, keep the React Query snapshot during POP/keep-alive restore. */
  allowRefetchOnMount?: boolean;
  /** Logged-in viewers can resolve group membership after the first image. */
  lookupGroupMembership?: boolean;
  /**
   * Session "not interested" authors. Discover paints those rows last, so the
   * LCP preload must use the same order instead of the raw rank order.
   */
  suppressedAuthorAddresses?: ReadonlySet<string>;
}

export const useHighlightsPostsBatch = (
  request: PostsRequest,
  enabled: boolean,
  options: UseHighlightsPostsBatchOptions = {}
): {
  error: Error | null;
  /** Loads the next posts of the ranked order; the feed calls it on scroll. */
  hydrateNext: () => Promise<void>;
  isFetching: boolean;
  isHydrating: boolean;
  isHydratingNext: boolean;
  isPending: boolean;
  isRanking: boolean;
  orderedIds: string[];
  posts: AnyPostFragment[];
  refetch: () => Promise<unknown>;
  /** Ranked posts that have not been loaded yet. */
  remainingCount: number;
} => {
  const apolloClient = useApolloClient();
  const queryClient = useQueryClient();
  const rankRequest: PostsRequest = useMemo(
    () => ({
      ...request,
      pageSize: PageSize.Fifty
    }),
    [request]
  );

  const queryKey = useMemo(
    () =>
      [
        "highlightsPostsPageBatch",
        "rankThenHydrate",
        HIGHLIGHTS_RANK_PAGE_BATCH_COUNT,
        HIGHLIGHTS_WINDOW_MS,
        rankRequest
      ] as const,
    [rankRequest]
  );

  const allowRefetchOnMount = options.allowRefetchOnMount ?? true;
  const lookupGroupMembership = options.lookupGroupMembership ?? false;
  const suppressedAuthorAddresses = options.suppressedAuthorAddresses;

  /**
   * Score the whole Discover window (10 × 50 root posts and quotes), then paint
   * the head of that order. A first-page order is not the feed.
   */
  const rankDiscoverFeed = async (
    booted: FeedBootstrap | null
  ): Promise<HighlightsPostsBatchResult> => {
    const cutoffMs = getHighlightsWindowCutoffMs();
    let rankPosts: HighlightsRankPost[];
    // Signed-in first load: the early-feed entry may already have scanned the
    // rank window while React booted. Only a complete, recent scan is used;
    // anything else falls through to the Apollo chain below.
    const earlyScan = await consumeEarlyHighlightsRankScan();

    if (isEarlyScanUsable(earlyScan)) {
      rankPosts = earlyScan.rankPosts;
    } else if (booted && booted.rankItems.length > 0 && booted.nextCursor) {
      const rest = await fetchHighlightsRankPageBatch(
        apolloClient,
        rankRequest,
        HIGHLIGHTS_RANK_PAGE_BATCH_COUNT - 1,
        { newerThanTimestampMs: cutoffMs, startCursor: booted.nextCursor }
      );
      rankPosts = dedupeById([
        ...(booted.rankItems as HighlightsRankPost[]),
        ...rest.posts
      ]);
    } else {
      const full = await fetchHighlightsRankPageBatch(
        apolloClient,
        rankRequest,
        HIGHLIGHTS_RANK_PAGE_BATCH_COUNT,
        { newerThanTimestampMs: cutoffMs }
      );
      rankPosts = full.posts;
    }

    const orderedIds = orderHighlightsRankPostIds(rankPosts);

    if (lookupGroupMembership) {
      const groupAddresses = collectHighlightsMembershipGroupAddresses(
        rankPosts,
        { skipAddresses: readCachedHighlightsGroupAddresses() }
      );

      if (groupAddresses.length > 0) {
        scheduleIdle(
          () => {
            void fetchHighlightsGroupMembership(apolloClient, groupAddresses);
          },
          {
            delayMs: MEMBERSHIP_LOOKUP_DELAY_MS,
            timeoutMs: MEMBERSHIP_LOOKUP_DELAY_MS + 2_000
          }
        );
      }
    }
    const viewportIds = orderedIds.slice(0, HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT);

    let byId = readHighlightsHydratedPostsById(queryClient);
    const missingViewportIds = viewportIds.filter((id) => !byId[id]);

    if (missingViewportIds.length > 0) {
      const fetched = await hydrateHighlightsPostsByIds(
        apolloClient,
        missingViewportIds,
        PageSize.Ten
      );
      writeHighlightsHydratedPosts(queryClient, fetched);
      byId = readHighlightsHydratedPostsById(queryClient);
    }

    const viewportPosts = viewportIds.flatMap((id) => {
      const post = byId[id];
      return post ? [post] : [];
    });
    // Discover paints a filtered, collapsed order, not the raw rank order.
    preloadPreparedDiscoverLcp(viewportPosts, { suppressedAuthorAddresses });

    return {
      orderedIds: withoutMissingHead(orderedIds, viewportPosts),
      posts: viewportPosts
    };
  };

  const query = useQuery({
    enabled,
    queryFn: async (): Promise<HighlightsPostsBatchResult> => {
      if (isEarlyDiscoverFeedEnabled()) {
        const early =
          readEarlyDiscoverFeed() ?? (await startEarlyDiscoverFeed());

        if (
          early &&
          early.orderedIds.length > 0 &&
          early.hydratePosts.length > 0 &&
          Date.now() - early.fetchedAt < HIGHLIGHTS_POSTS_BATCH_STALE_MS
        ) {
          writeHighlightsHydratedPosts(queryClient, early.hydratePosts);
          preloadPreparedDiscoverLcp(early.hydratePosts, {
            suppressedAuthorAddresses
          });

          return {
            orderedIds: withoutMissingHead(
              early.orderedIds,
              early.hydratePosts
            ),
            posts: early.hydratePosts
          };
        }
      }

      const booted = await readFeedBootstrap();

      return rankDiscoverFeed(booted);
    },
    queryKey,
    refetchOnMount: allowRefetchOnMount,
    refetchOnWindowFocus: false,
    staleTime: HIGHLIGHTS_POSTS_BATCH_STALE_MS
  });

  const rankedIds = query.data?.orderedIds ?? EMPTY_ORDERED_IDS;
  const [unavailableIds, setUnavailableIds] = useState(NO_IDS);
  const [isHydratingNext, setIsHydratingNext] = useState(false);
  const hydrateNextRef = useRef<Promise<void> | null>(null);
  const orderedIds = useMemo(
    () =>
      unavailableIds.size === 0
        ? rankedIds
        : rankedIds.filter((id) => !unavailableIds.has(id)),
    [rankedIds, unavailableIds]
  );

  /**
   * The feed only ever paints the contiguous hydrated prefix. Selecting it here
   * lets React Query's structural sharing keep the same array, so a write that
   * adds no visible row does not re-render Home.
   */
  const selectHydratedPrefix = useCallback(
    (byId: Record<string, AnyPostFragment>) =>
      resolveOrderedHydratedPosts(orderedIds, byId),
    [orderedIds]
  );

  const hydratedQuery = useQuery({
    enabled: enabled && Boolean(query.data?.orderedIds.length),
    queryFn: () =>
      Promise.resolve(readHighlightsHydratedPostsById(queryClient)),
    queryKey: HIGHLIGHTS_HYDRATED_POSTS_QUERY_KEY,
    select: selectHydratedPrefix,
    staleTime: Number.POSITIVE_INFINITY
  });

  const hydratedPrefix = hydratedQuery.data;

  const posts = useMemo(() => {
    if (orderedIds.length === 0) {
      return query.data?.posts ?? EMPTY_HIGHLIGHTS_POSTS;
    }

    if (hydratedPrefix && hydratedPrefix.length > 0) {
      return hydratedPrefix;
    }

    return query.data?.posts ?? EMPTY_HIGHLIGHTS_POSTS;
  }, [hydratedPrefix, orderedIds, query.data?.posts]);

  /**
   * The order is final after ranking; the posts themselves load a page at a
   * time as the reader nears the end. Loading all ~200 up front cost a slow
   * phone some twenty requests, plus their link previews, for a reader who
   * had not scrolled yet.
   */
  const hydrateNext = useCallback((): Promise<void> => {
    if (hydrateNextRef.current) {
      return hydrateNextRef.current;
    }

    const load = async (): Promise<void> => {
      setIsHydratingNext(true);

      try {
        const { missingIds, posts: nextPosts } = await loadNextRankedPosts(
          orderedIds,
          readHighlightsHydratedPostsById(queryClient),
          (ids) => hydrateHighlightsPostsByIds(apolloClient, ids, PageSize.Ten)
        );

        writeHighlightsHydratedPosts(queryClient, nextPosts);

        // Deleted since the ranking: the order closes up over them instead of
        // stopping there.
        if (missingIds.length > 0) {
          setUnavailableIds((current) => new Set([...current, ...missingIds]));
        }
      } catch {
        await new Promise((resolve) => {
          setTimeout(resolve, HYDRATE_RETRY_PAUSE_MS);
        });
      } finally {
        hydrateNextRef.current = null;
        setIsHydratingNext(false);
      }
    };

    hydrateNextRef.current = load();
    return hydrateNextRef.current;
  }, [apolloClient, orderedIds, queryClient]);

  const isRanking = query.isPending && orderedIds.length === 0;
  const remainingCount = Math.max(0, orderedIds.length - posts.length);

  return {
    error: query.error,
    hydrateNext,
    isFetching: query.isFetching,
    isHydrating: query.isFetching,
    isHydratingNext,
    isPending: query.isPending,
    isRanking,
    orderedIds,
    posts,
    refetch: query.refetch,
    remainingCount
  };
};
