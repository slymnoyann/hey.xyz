import { NetworkStatus, useApolloClient } from "@apollo/client";
import { ChatBubbleBottomCenterIcon } from "@heroicons/react/24/outline";
import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef
} from "react";
import { useNavigate } from "react-router";
import SoftErrorBoundary from "@/components/Common/SoftErrorBoundary";
import HomePostFeed from "@/components/Home/HomePostFeed";
import SuggestedGroupsCarouselPlaceholder from "@/components/Home/SuggestedGroupsCarouselPlaceholder";
import SinglePost from "@/components/Post/SinglePost";
import { FeedSidebarIntroCardRow } from "@/components/Shared/Sidebar/FeedSidebarIntroCard";
import { HOME_FEED_POST_FILTER } from "@/data/constants";
import { HomeFeedType } from "@/data/enums";
import { HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT } from "@/data/highlightsFeed";
import { appendExplorePremiumContinuation } from "@/helpers/appendExplorePremiumContinuation";
import { buildGlobalAllPostsRequest } from "@/helpers/buildGlobalAllPostsRequest";
import { ensureLeaderboardExclusionsLoaded } from "@/helpers/ensureLeaderboardExclusionsLoaded";
import { filterAllPostsFeedPosts } from "@/helpers/filterAllPostsFeedPosts";
import { filterVisibleHomeFeedAnyPosts } from "@/helpers/filterVisibleHomeFeed";
import { buildHomeFeedCacheKey } from "@/helpers/homeFeedCacheKey";
import { buildHighlightsHeadSnapshot } from "@/helpers/homeFeedNewItems";
import { filterLowSubstanceHighlightsPosts } from "@/helpers/isLowSubstanceHighlightsPost";
import { idlePrefetchBelowFoldFeedMedia } from "@/helpers/prefetchPostFeedMedia";
import { idlePrefetchFeedPremiumTiersFromAnyPosts } from "@/helpers/prefetchPremiumTiers";
import { collectFeedPostActionStatIds } from "@/helpers/refetchFeedPostActionStats";
import {
  collectExploreFeedTranslatableContents,
  type ExploreFeedTranslationRow
} from "@/helpers/translate/collectExploreFeedTranslatableContents";
import { useAllPostsPremiumAuthorEligibility } from "@/hooks/useAllPostsPremiumAuthorEligibility";
import { useFeedPostsQuery } from "@/hooks/useFeedPostsQuery";
import useFeedTranslationWarmup from "@/hooks/useFeedTranslationWarmup";
import useFeedUnderflowBackfill from "@/hooks/useFeedUnderflowBackfill";
import { useHighlightsPostsBatch } from "@/hooks/useHighlightsPostsBatch";
import useHoldFeedScrollOnVisiblePost from "@/hooks/useHoldFeedScrollOnVisiblePost";
import { useLeaderboardExclusionRevision } from "@/hooks/useLeaderboardExclusionRevision";
import { useLocale } from "@/hooks/useLocale";
import { useMutedWordsRevision } from "@/hooks/useMutedWordsRevision";
import usePreparedHighlightsFeed from "@/hooks/usePreparedHighlightsFeed";
import useSoftRefreshOnEpochChange from "@/hooks/useSoftRefreshOnEpochChange";
import {
  type AnyPostFragment,
  PageSize,
  type PostsRequest,
  PostType
} from "@/indexer/generated";
import { useHomeFeedManualRefreshStore } from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import { homeFeedTabCoordinationStore } from "@/store/non-persisted/home/useHomeFeedTabCoordinationStore";
import useNotInterestedAuthorSessionStore from "@/store/non-persisted/post/useNotInterestedAuthorSessionStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const SuggestedGroupsCarousel = lazy(
  () => import("@/components/Home/SuggestedGroupsCarousel")
);

/** Ranked posts left when the posts after them start loading (two pages). */
const CONTINUATION_PRELOAD_REMAINING = 20;
/** Rows that fill the first screen on any device. */
const MIN_FIRST_SCREEN_ITEMS = 5;

const HomeHighlights = () => {
  const apolloClient = useApolloClient();
  const { locale, t } = useLocale();
  const mutedWordsRevision = useMutedWordsRevision();
  const navigate = useNavigate();
  const { currentAccount } = useAccountStore();
  const { addresses: suppressedAuthors } = useNotInterestedAuthorSessionStore();
  const suppressedSignature = [...suppressedAuthors].sort().join("|");

  useHoldFeedScrollOnVisiblePost(
    suppressedSignature,
    buildHomeFeedCacheKey("highlights-sg")
  );
  const { isRefreshing } = useHomeFeedManualRefreshStore();

  const highlightsRequest: PostsRequest = useMemo(
    () => ({
      filter: {
        ...HOME_FEED_POST_FILTER,
        postTypes: [PostType.Root, PostType.Quote]
      },
      pageSize: PageSize.Ten
    }),
    []
  );

  const highlightsBatch = useHighlightsPostsBatch(highlightsRequest, true, {
    allowRefetchOnMount: true,
    lookupGroupMembership: Boolean(currentAccount),
    suppressedAuthorAddresses: suppressedAuthors
  });

  const filteredPosts = useMemo(
    () =>
      filterLowSubstanceHighlightsPosts(
        filterVisibleHomeFeedAnyPosts(
          highlightsBatch.posts as AnyPostFragment[]
        )
      ),
    [highlightsBatch.posts, mutedWordsRevision, suppressedSignature]
  );

  const {
    isReady: isHighlightsFeedReady,
    isVerifying: isHighlightsFeedVerifying,
    items: virtualFeedItems
  } = usePreparedHighlightsFeed(filteredPosts);

  const {
    hydrateNext,
    isHydratingNext,
    remainingCount: remainingHighlightsCount
  } = highlightsBatch;
  const hasMoreHighlights = remainingHighlightsCount > 0;
  // The posts after the ranked ones, and the member list that filters them,
  // load when the reader gets close: most never reach the end of the ranking.
  const isNearHighlightsEnd =
    !highlightsBatch.isRanking &&
    highlightsBatch.posts.length > 0 &&
    remainingHighlightsCount <= CONTINUATION_PRELOAD_REMAINING;

  const highlightsSettled =
    !highlightsBatch.isRanking &&
    !hasMoreHighlights &&
    !highlightsBatch.isHydrating &&
    isHighlightsFeedReady &&
    !isHighlightsFeedVerifying;

  useEffect(() => {
    void ensureLeaderboardExclusionsLoaded();
  }, []);

  const exclusionRevision = useLeaderboardExclusionRevision();
  const {
    eligiblePremiumAuthors,
    isPending: isPremiumGatePending,
    requirePremiumAuthor
  } = useAllPostsPremiumAuthorEligibility(isNearHighlightsEnd);
  const continuationRequest = useMemo(() => buildGlobalAllPostsRequest(), []);
  const {
    data: continuationData,
    error: continuationError,
    fetchMore: fetchMoreContinuation,
    networkStatus: continuationNetworkStatus,
    refetch: refetchContinuation
  } = useFeedPostsQuery({
    fetchPolicy: "cache-and-network",
    notifyOnNetworkStatusChange: true,
    skip: !isNearHighlightsEnd,
    variables: { request: continuationRequest }
  });

  const continuationRawPosts = (continuationData?.posts?.items ??
    []) as AnyPostFragment[];
  const continuationPageInfo = continuationData?.posts?.pageInfo;
  const continuationHasNext =
    Boolean(continuationPageInfo?.next) && !continuationError;
  const isFetchingMoreContinuation =
    continuationNetworkStatus === NetworkStatus.fetchMore;
  const continuationInitialLoading =
    highlightsSettled &&
    continuationRawPosts.length === 0 &&
    (isPremiumGatePending ||
      continuationNetworkStatus === NetworkStatus.loading ||
      continuationNetworkStatus === NetworkStatus.setVariables ||
      continuationNetworkStatus === NetworkStatus.refetch);

  const premiumContinuationPosts = useMemo(
    () =>
      highlightsSettled
        ? filterLowSubstanceHighlightsPosts(
            filterAllPostsFeedPosts(continuationRawPosts, {
              eligiblePremiumAuthors,
              premiumGatePending: isPremiumGatePending,
              requirePremiumAuthor
            })
          )
        : [],
    [
      continuationRawPosts,
      eligiblePremiumAuthors,
      exclusionRevision,
      highlightsSettled,
      isPremiumGatePending,
      mutedWordsRevision,
      requirePremiumAuthor
    ]
  );

  // Ranked posts (score >= 5) stay first. Premium posts then continue in
  // publication order, with the same caption-length gate as the ranked head.
  const displayedFeedItems = useMemo(
    () =>
      highlightsSettled
        ? appendExplorePremiumContinuation(
            virtualFeedItems,
            premiumContinuationPosts
          )
        : virtualFeedItems,
    [highlightsSettled, premiumContinuationPosts, virtualFeedItems]
  );

  const handleEndReached = useCallback(async () => {
    if (hasMoreHighlights) {
      await hydrateNext();
      return;
    }

    if (
      !highlightsSettled ||
      !continuationHasNext ||
      !continuationPageInfo?.next ||
      isFetchingMoreContinuation
    ) {
      return;
    }

    await fetchMoreContinuation({
      variables: {
        request: {
          ...continuationRequest,
          cursor: continuationPageInfo.next
        }
      }
    });
  }, [
    continuationHasNext,
    continuationPageInfo?.next,
    continuationRequest,
    fetchMoreContinuation,
    hasMoreHighlights,
    highlightsSettled,
    hydrateNext,
    isFetchingMoreContinuation
  ]);

  const { isUnderflowNeeded } = useFeedUnderflowBackfill({
    // Ranked posts wait for the reader; only a nearly empty first screen
    // (rows hidden by filters) asks for more by itself.
    enabled: hasMoreHighlights
      ? !highlightsBatch.isRanking &&
        displayedFeedItems.length < MIN_FIRST_SCREEN_ITEMS
      : highlightsSettled && !continuationError && !isPremiumGatePending,
    fetchNextPage: handleEndReached,
    hasMoreRaw: hasMoreHighlights || continuationHasNext,
    isFetchingMore: isHydratingNext || isFetchingMoreContinuation,
    isLoading: continuationInitialLoading,
    rawCount: highlightsBatch.posts.length + continuationRawPosts.length,
    visibleCount: displayedFeedItems.length
  });

  const waitingForContinuation =
    highlightsSettled &&
    displayedFeedItems.length === virtualFeedItems.length &&
    !continuationError &&
    (isPremiumGatePending ||
      continuationInitialLoading ||
      isUnderflowNeeded ||
      isFetchingMoreContinuation);

  const actionStatPostIdsRef = useRef<string[]>([]);
  actionStatPostIdsRef.current = [
    ...collectFeedPostActionStatIds(filteredPosts),
    ...collectFeedPostActionStatIds(premiumContinuationPosts)
  ];

  useSoftRefreshOnEpochChange(
    HomeFeedType.HIGHLIGHTS,
    () => {
      void highlightsBatch.refetch();

      if (highlightsSettled) {
        void refetchContinuation();
      }
    },
    {
      apolloClient,
      getPostIds: () => actionStatPostIdsRef.current
    }
  );

  const hasFirstHydratedContent = highlightsBatch.posts.length > 0;
  const isScanning = highlightsBatch.isHydrating;
  const loading =
    highlightsBatch.isRanking ||
    (highlightsBatch.isPending && !hasFirstHydratedContent) ||
    isHighlightsFeedVerifying ||
    !isHighlightsFeedReady ||
    (displayedFeedItems.length === 0 &&
      (isScanning ||
        (hasMoreHighlights && (isHydratingNext || isUnderflowNeeded)))) ||
    (highlightsSettled &&
      displayedFeedItems.length === 0 &&
      !continuationError &&
      (isPremiumGatePending ||
        continuationInitialLoading ||
        isUnderflowNeeded ||
        isFetchingMoreContinuation));

  useFeedTranslationWarmup({
    collectContents: (items: readonly ExploreFeedTranslationRow[]) =>
      collectExploreFeedTranslatableContents(items),
    enabled: !highlightsBatch.isRanking && hasFirstHydratedContent,
    feedLoading: loading,
    initialBackfillPending: false,
    items: displayedFeedItems,
    locale
  });

  useEffect(() => {
    homeFeedTabCoordinationStore
      .getState()
      .setTabFeedLoading(HomeFeedType.HIGHLIGHTS, loading);

    return () => {
      homeFeedTabCoordinationStore
        .getState()
        .setTabFeedLoading(HomeFeedType.HIGHLIGHTS, false);
    };
  }, [loading]);

  useEffect(() => {
    if (virtualFeedItems.length === 0) {
      return;
    }

    if (!homeFeedTabCoordinationStore.getState().highlightsHeadSnapshot) {
      homeFeedTabCoordinationStore
        .getState()
        .setHighlightsHeadSnapshot(
          buildHighlightsHeadSnapshot(virtualFeedItems.map((item) => item.id))
        );
    }
  }, [virtualFeedItems]);

  useEffect(() => {
    if (!isRefreshing[HomeFeedType.HIGHLIGHTS] && virtualFeedItems.length > 0) {
      homeFeedTabCoordinationStore
        .getState()
        .setHighlightsHeadSnapshot(
          buildHighlightsHeadSnapshot(virtualFeedItems.map((item) => item.id))
        );
    }
  }, [isRefreshing, virtualFeedItems]);

  useEffect(() => {
    if (highlightsBatch.isRanking || filteredPosts.length === 0) {
      return;
    }

    // Premium tiers always prefetch as soon as viewport posts exist — do not
    // wait for full speculative hydrate.
    const cancelPremium =
      idlePrefetchFeedPremiumTiersFromAnyPosts(filteredPosts);

    // Images further down wait for the first scroll-driven page.
    if (
      highlightsBatch.isHydrating ||
      (hasMoreHighlights &&
        highlightsBatch.posts.length <= HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT)
    ) {
      return () => {
        cancelPremium();
      };
    }

    const cancelMedia = idlePrefetchBelowFoldFeedMedia([
      ...filteredPosts,
      ...premiumContinuationPosts
    ]);

    return () => {
      cancelMedia?.();
      cancelPremium();
    };
  }, [
    filteredPosts,
    hasMoreHighlights,
    highlightsBatch.isHydrating,
    highlightsBatch.isRanking,
    highlightsBatch.posts.length,
    premiumContinuationPosts
  ]);

  const handleDiscoverAccounts = useCallback((): void => {
    navigate("/connect");
  }, [navigate]);

  const error = highlightsBatch.error
    ? { message: highlightsBatch.error.message }
    : displayedFeedItems.length === 0 && continuationError
      ? continuationError
      : undefined;

  return (
    <HomePostFeed
      caughtUpAction={{
        label: t("home.feed.caughtUpDiscoverAccounts"),
        onClick: handleDiscoverAccounts
      }}
      emptyIcon={<ChatBubbleBottomCenterIcon className="size-icon-3xl" />}
      emptyMessage={t("home.feed.emptyHighlightsMessage")}
      error={error}
      errorTitle={t("home.failedToLoadHighlights")}
      flushListTop
      handleEndReached={handleEndReached}
      hasMore={
        hasMoreHighlights ||
        (highlightsSettled && continuationHasNext && !waitingForContinuation)
      }
      hideListUntilLoaded
      isCaughtUpPending={waitingForContinuation}
      isFetchingMore={isHydratingNext || isFetchingMoreContinuation}
      items={displayedFeedItems}
      kind="highlights-sg"
      loading={loading}
      renderItem={(row) => {
        if (row.variant === "sidebarIntro") {
          return <FeedSidebarIntroCardRow card={row.card} key={row.id} />;
        }

        if (row.variant === "suggestedGroups") {
          return (
            <SoftErrorBoundary key={row.id}>
              <Suspense fallback={<SuggestedGroupsCarouselPlaceholder />}>
                <SuggestedGroupsCarousel />
              </Suspense>
            </SoftErrorBoundary>
          );
        }

        if (row.variant === "whoToFollow") {
          return null;
        }

        return row.variant === "collapsedReposts" ? (
          <SinglePost
            key={row.id}
            post={row.timelineItem.primary}
            timelineItem={row.timelineItem}
          />
        ) : row.variant === "collapsedDuplicateContent" ? (
          <SinglePost
            duplicateContentPosts={row.duplicates}
            key={row.id}
            post={row.primary}
          />
        ) : (
          <SinglePost key={row.id} post={row.post} />
        );
      }}
    />
  );
};

export default memo(HomeHighlights);
