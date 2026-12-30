import { NetworkStatus, useApolloClient } from "@apollo/client";
import { UserGroupIcon } from "@heroicons/react/24/outline";
import {
  lazy,
  memo,
  Suspense,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useNavigate } from "react-router";
import { useStore } from "zustand";
import HomePostFeed from "@/components/Home/HomePostFeed";
import SuggestedGroupsCarouselPlaceholder from "@/components/Home/SuggestedGroupsCarouselPlaceholder";
import SinglePost from "@/components/Post/SinglePost";
import DiscoverMembersList from "@/components/Shared/Account/DiscoverMembersList";
import { FeedSidebarIntroCardRow } from "@/components/Shared/Sidebar/FeedSidebarIntroCard";
import { HomeFeedType } from "@/data/enums";
import buildFollowingTimelineRequest from "@/helpers/buildFollowingTimelineRequest";
import { isFollowingCommentTimelineItem } from "@/helpers/expandFollowingComments";
import { feedTimelineDocument } from "@/helpers/feedQueryDocuments";
import { filterVisibleHomeFeedTimelineItems } from "@/helpers/filterVisibleHomeFeed";
import {
  consumeFollowingTimelineBootstrap,
  isFollowingTimelineBootstrapPending,
  waitForFollowingTimelineBootstrap
} from "@/helpers/followingTimelineBootstrap";
import {
  type FollowingThreadRow,
  groupFollowingCommentThreads
} from "@/helpers/groupFollowingCommentThreads";
import { buildHomeFeedCacheKey } from "@/helpers/homeFeedCacheKey";
import { mergeAdjacentRepostTimelineItems } from "@/helpers/mergeAdjacentRepostTimelineItems";
import { shouldSkipNetworkPrefetch } from "@/helpers/navigation/prefetchGuards";
import { partitionPreservingRelativeOrder } from "@/helpers/partitionPreservingRelativeOrder";
import { prefetchTimelineFeedPostSlugs } from "@/helpers/prefetchFeedPostSlugs";
import { idlePrefetchBelowFoldFeedMedia } from "@/helpers/prefetchPostFeedMedia";
import { idlePrefetchFeedPremiumTiersFromTimelineItems } from "@/helpers/prefetchPremiumTiers";
import { collectFeedPostActionStatIds } from "@/helpers/refetchFeedPostActionStats";
import sanitizeGraphFollowCount from "@/helpers/sanitizeGraphFollowCount";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import {
  isSidebarIntroFeedItem,
  type SidebarIntroFeedItem
} from "@/helpers/sidebarIntroFeedCards";
import {
  isSuggestedGroupsFeedItem,
  type SuggestedGroupsFeedItem
} from "@/helpers/suggestedGroupsFeed";
import { collectTimelineFeedTranslatableContents } from "@/helpers/translate/collectTimelineFeedTranslatableContents";
import { useFeedTimelineQuery } from "@/hooks/useFeedTimelineQuery";
import useFeedTranslationWarmup from "@/hooks/useFeedTranslationWarmup";
import useHoldFeedScrollOnVisiblePost from "@/hooks/useHoldFeedScrollOnVisiblePost";
import { useLocale } from "@/hooks/useLocale";
import { useMutedWordsRevision } from "@/hooks/useMutedWordsRevision";
import { useSetHomeFeedType } from "@/hooks/useSetHomeFeedType";
import { useSocialPaymentFeeFilteredTimelineItems } from "@/hooks/useSocialPaymentFeeFilteredFeeds";
import useSoftRefreshOnEpochChange from "@/hooks/useSoftRefreshOnEpochChange";
import {
  AccountStatsDocument,
  type AccountStatsQuery,
  type TimelineItemFragment,
  type TimelineRequest,
  useAccountStatsQuery
} from "@/indexer/generated";
import { optimisticFollowStore } from "@/store/non-persisted/account/useOptimisticFollowStore";
import { homeFeedTabCoordinationStore } from "@/store/non-persisted/home/useHomeFeedTabCoordinationStore";
import useNotInterestedAuthorSessionStore from "@/store/non-persisted/post/useNotInterestedAuthorSessionStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import FollowingCommentRow from "./FollowingCommentRow";

// Its join buttons bring the wallet code (120 KB); the posts do not wait for it.
const SuggestedGroupsCarousel = lazy(
  () => import("@/components/Home/SuggestedGroupsCarousel")
);

const readCachedFollowingCount = (
  client: ReturnType<typeof useApolloClient>,
  accountAddress: string
): number | null => {
  try {
    const cached = client.readQuery<AccountStatsQuery>({
      query: AccountStatsDocument,
      variables: { request: { account: accountAddress } }
    });

    if (!cached?.accountStats?.graphFollowStats) {
      return null;
    }

    return sanitizeGraphFollowCount(
      cached.accountStats.graphFollowStats.following
    );
  } catch {
    return null;
  }
};

type TimelineFeedRow =
  | FollowingThreadRow
  | SidebarIntroFeedItem
  | SuggestedGroupsFeedItem;

const isTimelineFeedPostItem = (
  item: TimelineFeedRow
): item is FollowingThreadRow =>
  !isSidebarIntroFeedItem(item) && !isSuggestedGroupsFeedItem(item);

const toTimelineItem = (item: TimelineFeedRow): TimelineItemFragment | null =>
  isTimelineFeedPostItem(item) ? item : null;

const collectFollowingFeedContents = (
  items: readonly TimelineFeedRow[]
): readonly string[] =>
  collectTimelineFeedTranslatableContents(
    items.flatMap((item) => {
      const timelineItem = toTimelineItem(item);
      return timelineItem ? [timelineItem] : [];
    })
  );

const Timeline = () => {
  const apolloClient = useApolloClient();
  const { locale, t } = useLocale();
  const mutedWordsRevision = useMutedWordsRevision();
  const navigate = useNavigate();
  const { currentAccount } = useAccountStore();
  const setHomeFeedType = useSetHomeFeedType();
  const accountAddress = currentAccount?.address;

  const {
    data: statsData,
    loading: statsLoading,
    refetch: refetchStats
  } = useAccountStatsQuery({
    fetchPolicy: "cache-first",
    skip: !accountAddress,
    variables: { request: { account: accountAddress as string } }
  });

  const hasOptimisticFollowing = useStore(optimisticFollowStore, (state) =>
    Object.values(state.followStateByAddress).some(Boolean)
  );

  const cachedFollowingCount = accountAddress
    ? readCachedFollowingCount(apolloClient, accountAddress)
    : null;
  const statsReady =
    Boolean(statsData) || !statsLoading || cachedFollowingCount !== null;
  const followingCount =
    statsData?.accountStats?.graphFollowStats != null
      ? sanitizeGraphFollowCount(
          statsData.accountStats.graphFollowStats.following
        )
      : (cachedFollowingCount ?? 0);
  // Empty shortcut once we know following is 0 (cache or network). Timeline
  // otherwise starts in parallel with accountStats — no stats wait waterfall.
  const hasNoFollowing =
    statsReady && followingCount === 0 && !hasOptimisticFollowing;

  const request: TimelineRequest = useMemo(
    () =>
      accountAddress
        ? buildFollowingTimelineRequest(accountAddress)
        : { account: undefined },
    [accountAddress]
  );

  // Skip only when we know following is empty; otherwise start timeline immediately.
  const skipTimelineQuery = !accountAddress || hasNoFollowing;

  // When the pre-React fetch of this page is still in flight and the cache has
  // nothing to show, wait for it (bounded) rather than sending the same query
  // in parallel. A cached page renders right away and is not held back.
  const [isWaitingForBootstrap, setIsWaitingForBootstrap] = useState(() => {
    if (!accountAddress || !isFollowingTimelineBootstrapPending()) {
      return false;
    }

    try {
      return !apolloClient.readQuery({
        query: feedTimelineDocument,
        variables: { request: buildFollowingTimelineRequest(accountAddress) }
      });
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!isWaitingForBootstrap) {
      return;
    }

    let cancelled = false;

    void waitForFollowingTimelineBootstrap().then(() => {
      if (!cancelled) {
        setIsWaitingForBootstrap(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isWaitingForBootstrap]);

  // Seed from the pre-React Following fetch so cache-first paints without waiting
  // on a second GraphQL round trip after the Timeline chunk mounts.
  if (!skipTimelineQuery) {
    consumeFollowingTimelineBootstrap(apolloClient, request);
  }

  const { data, error, fetchMore, loading, networkStatus, refetch } =
    useFeedTimelineQuery({
      fetchPolicy: "cache-first",
      notifyOnNetworkStatusChange: true,
      skip: skipTimelineQuery || isWaitingForBootstrap,
      variables: { request }
    });

  const refetchFollowing = useCallback(async () => {
    const statsResult = await refetchStats();
    const nextFollowingCount = sanitizeGraphFollowCount(
      statsResult.data?.accountStats?.graphFollowStats?.following
    );
    // When following was 0, the timeline query was skipped — the next render
    // enables it and Apollo fetches. Only refetch when already active.
    if (nextFollowingCount > 0 && !skipTimelineQuery) {
      await refetch();
    }
  }, [refetch, refetchStats, skipTimelineQuery]);

  const feed = data?.timeline?.items as TimelineItemFragment[] | undefined;
  const pageInfo = data?.timeline?.pageInfo;
  const hasMore = Boolean(pageInfo?.next) && !hasNoFollowing;

  const fetchNextPage = useCallback(async () => {
    if (!pageInfo?.next || skipTimelineQuery) {
      return;
    }

    await fetchMore({
      variables: { request: { ...request, cursor: pageInfo.next } }
    });
  }, [fetchMore, pageInfo?.next, request, skipTimelineQuery]);

  const { addresses: suppressedAuthors } = useNotInterestedAuthorSessionStore();
  const suppressedSignature = [...suppressedAuthors].sort().join("|");

  useHoldFeedScrollOnVisiblePost(
    suppressedSignature,
    buildHomeFeedCacheKey("following-sg")
  );

  const filteredPosts = useMemo(() => {
    if (hasNoFollowing) {
      return [];
    }

    return filterVisibleHomeFeedTimelineItems(feed ?? []);
  }, [feed, hasNoFollowing, mutedWordsRevision, suppressedSignature]);

  const mergedPosts = useMemo(
    () => mergeAdjacentRepostTimelineItems(filteredPosts),
    [filteredPosts]
  );

  const { feeCheckUnavailable, visibleItems } =
    useSocialPaymentFeeFilteredTimelineItems(mergedPosts, true);

  const commentRows = useMemo(
    () =>
      groupFollowingCommentThreads(visibleItems, {
        viewerAddress: accountAddress
      }),
    [accountAddress, visibleItems]
  );

  const orderedRows = useMemo(() => {
    const isSuppressedItem = (item: TimelineItemFragment): boolean => {
      const addresses = [
        item.primary.author.address,
        ...(item.comments ?? []).map((comment) => comment.author.address)
      ];

      return addresses.some(
        (address) =>
          typeof address === "string" &&
          suppressedAuthors.has(address.toLowerCase())
      );
    };

    return partitionPreservingRelativeOrder(commentRows, isSuppressedItem);
  }, [commentRows, suppressedAuthors]);

  const displayedFeedItems: TimelineFeedRow[] = orderedRows;

  const actionStatPostIdsRef = useRef<string[]>([]);
  actionStatPostIdsRef.current = collectFeedPostActionStatIds(
    visibleItems.flatMap((item) => {
      if (!isTimelineFeedPostItem(item) || !item.primary) {
        return [];
      }

      return [item.primary];
    })
  );

  useSoftRefreshOnEpochChange(HomeFeedType.FOLLOWING, refetchFollowing, {
    apolloClient,
    getPostIds: () => actionStatPostIdsRef.current
  });

  const hollowCachedFeed =
    (feed?.length ?? 0) > 0 && (feed ?? []).every((item) => !item?.primary);
  const didRefetchHollowFeed = useRef(false);

  useEffect(() => {
    if (
      !hollowCachedFeed ||
      didRefetchHollowFeed.current ||
      skipTimelineQuery
    ) {
      return;
    }

    didRefetchHollowFeed.current = true;
    void refetch();
  }, [hollowCachedFeed, refetch, skipTimelineQuery]);

  const feedLoading =
    !hasNoFollowing &&
    (loading || hollowCachedFeed || isWaitingForBootstrap) &&
    mergedPosts.length === 0;
  const isFetchingMore = networkStatus === NetworkStatus.fetchMore;

  useFeedTranslationWarmup({
    collectContents: collectFollowingFeedContents,
    enabled: !hasNoFollowing,
    feedLoading,
    initialBackfillPending: false,
    items: displayedFeedItems,
    locale
  });

  useEffect(() => {
    homeFeedTabCoordinationStore
      .getState()
      .setTabFeedLoading(HomeFeedType.FOLLOWING, feedLoading);

    return () => {
      homeFeedTabCoordinationStore
        .getState()
        .setTabFeedLoading(HomeFeedType.FOLLOWING, false);
    };
  }, [feedLoading]);

  useEffect(() => {
    if (feedLoading || displayedFeedItems.length === 0) {
      return;
    }

    return scheduleIdle(
      () => {
        // Guesses, not needs: a slow or metered line keeps its bandwidth.
        if (shouldSkipNetworkPrefetch()) {
          return;
        }

        prefetchTimelineFeedPostSlugs(apolloClient, orderedRows);
      },
      { delayMs: 5000, timeoutMs: 1500 }
    );
  }, [apolloClient, displayedFeedItems, feedLoading, orderedRows]);

  useEffect(() => {
    if (feedLoading || visibleItems.length === 0) {
      return;
    }

    const timelineItems = orderedRows.flatMap((item) => {
      const timelineItem = toTimelineItem(item);
      return timelineItem ? [timelineItem] : [];
    });
    const posts = timelineItems.flatMap((item) =>
      item.primary ? [item.primary] : []
    );

    const cancelMedia = idlePrefetchBelowFoldFeedMedia(posts);
    const cancelPremium =
      idlePrefetchFeedPremiumTiersFromTimelineItems(timelineItems);

    return () => {
      cancelMedia?.();
      cancelPremium();
    };
  }, [feedLoading, orderedRows]);

  const timelineEmptyMessage =
    feeCheckUnavailable && mergedPosts.length > 0
      ? t("home.socialPaymentFeeCheckUnavailable")
      : t("home.feed.emptyFollowingMessage");

  const handleExploreHighlights = useCallback((): void => {
    startTransition(() => {
      setHomeFeedType(HomeFeedType.HIGHLIGHTS);
    });
  }, [setHomeFeedType]);

  const handleDiscoverAccounts = useCallback((): void => {
    navigate("/connect");
  }, [navigate]);

  return (
    <HomePostFeed
      caughtUpAction={{
        label: t("home.feed.caughtUpExploreHighlights"),
        onClick: handleExploreHighlights
      }}
      caughtUpBelow={<DiscoverMembersList deferMount showIntro />}
      emptyAction={{
        label: t("home.feed.emptyFollowingCta"),
        onClick: handleDiscoverAccounts
      }}
      emptyBelow={
        hasNoFollowing ? (
          <DiscoverMembersList className="mt-3" deferMount showIntro />
        ) : null
      }
      emptyIcon={<UserGroupIcon className="size-icon-3xl" />}
      emptyMessage={timelineEmptyMessage}
      error={hasNoFollowing ? undefined : error}
      errorTitle={t("home.failedToLoadTimeline")}
      flushListTop
      handleEndReached={fetchNextPage}
      hasMore={hasMore}
      isFetchingMore={isFetchingMore}
      items={displayedFeedItems}
      kind="following-sg"
      loading={feedLoading}
      renderItem={(row) => {
        if (isSuggestedGroupsFeedItem(row)) {
          return (
            <Suspense
              fallback={<SuggestedGroupsCarouselPlaceholder />}
              key={row.id}
            >
              <SuggestedGroupsCarousel />
            </Suspense>
          );
        }

        if (isSidebarIntroFeedItem(row)) {
          return <FeedSidebarIntroCardRow card={row.card} key={row.id} />;
        }

        if (isFollowingCommentTimelineItem(row)) {
          return <FollowingCommentRow item={row} key={row.id} />;
        }

        return (
          <SinglePost key={row.id} post={row.primary} timelineItem={row} />
        );
      }}
    />
  );
};

export default memo(Timeline);
