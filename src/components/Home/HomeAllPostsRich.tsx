import { NetworkStatus, useApolloClient } from "@apollo/client";
import { ChatBubbleBottomCenterIcon } from "@heroicons/react/24/outline";
import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import HomePostFeed from "@/components/Home/HomePostFeed";
import SuggestedGroupsCarousel from "@/components/Home/SuggestedGroupsCarousel";
import SinglePost from "@/components/Post/SinglePost";
import PopularCommunitiesList from "@/components/Shared/Group/PopularCommunitiesList";
import { FeedSidebarIntroCardRow } from "@/components/Shared/Sidebar/FeedSidebarIntroCard";
import { HomeFeedType } from "@/data/enums";
import { keepFirstAdjacentDuplicateContentPosts } from "@/helpers/collapseAdjacentDuplicateAuthorPosts";
import type { ExplorePostFeedVirtualItem } from "@/helpers/collapseAdjacentExploreReposts";
import { filterVisibleHomeFeedAnyPosts } from "@/helpers/filterVisibleHomeFeed";
import { shouldSkipNetworkPrefetch } from "@/helpers/navigation/prefetchGuards";
import { prefersReducedMotion } from "@/helpers/prefersReducedMotion";
import { prefetchExploreFeedPostSlugs } from "@/helpers/prefetchFeedPostSlugs";
import { idlePrefetchBelowFoldFeedMedia } from "@/helpers/prefetchPostFeedMedia";
import { idlePrefetchFeedPremiumTiersFromAnyPosts } from "@/helpers/prefetchPremiumTiers";
import { collectFeedPostActionStatIds } from "@/helpers/refetchFeedPostActionStats";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import {
  collectExploreFeedTranslatableContents,
  type ExploreFeedTranslationRow
} from "@/helpers/translate/collectExploreFeedTranslatableContents";
import { useBatchedForYouFeedPosts } from "@/hooks/useBatchedForYouFeedPosts";
import useFeedTranslationWarmup from "@/hooks/useFeedTranslationWarmup";
import { useJoinedGroupFeedAddresses } from "@/hooks/useJoinedGroupFeedAddresses";
import { useLocale } from "@/hooks/useLocale";
import { useMutedWordsRevision } from "@/hooks/useMutedWordsRevision";
import { useSocialPaymentFeeFilteredAnyPosts } from "@/hooks/useSocialPaymentFeeFilteredFeeds";
import useSoftRefreshOnEpochChange from "@/hooks/useSoftRefreshOnEpochChange";
import { homeFeedTabCoordinationStore } from "@/store/non-persisted/home/useHomeFeedTabCoordinationStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const HomeAllPostsRich = () => {
  const apolloClient = useApolloClient();
  const { locale, t } = useLocale();
  const mutedWordsRevision = useMutedWordsRevision();
  const { currentAccount } = useAccountStore();
  const groupSuggestionsRef = useRef<HTMLDivElement>(null);
  const accountAddress = currentAccount?.address;

  const {
    error: groupsError,
    feedAddresses,
    loading: groupsLoading,
    refetch: refetchJoinedGroups
  } = useJoinedGroupFeedAddresses(accountAddress);

  // Start posts as soon as any feed addresses exist; groups keep paginating.
  const skipPostsQuery =
    !accountAddress || (feedAddresses.length === 0 && groupsLoading);

  const {
    error: postsError,
    fetchNextPage,
    hasMore,
    isFetchingMore,
    loading: postsLoading,
    networkStatus,
    posts: rawPosts,
    refetch
  } = useBatchedForYouFeedPosts({
    feedAddresses,
    skip: skipPostsQuery
  });

  const blockedFilteredPosts = useMemo(
    () =>
      filterVisibleHomeFeedAnyPosts(rawPosts).filter(
        (post) =>
          !post.author.operations?.hasBlockedMe &&
          !post.author.operations?.isBlockedByMe
      ),
    [mutedWordsRevision, rawPosts]
  );

  const { visiblePosts: feeVisiblePosts } =
    useSocialPaymentFeeFilteredAnyPosts(blockedFilteredPosts);

  const visiblePosts = useMemo(
    () => keepFirstAdjacentDuplicateContentPosts(feeVisiblePosts),
    [feeVisiblePosts]
  );

  const actionStatPostIdsRef = useRef<string[]>([]);
  actionStatPostIdsRef.current = collectFeedPostActionStatIds(visiblePosts);

  useSoftRefreshOnEpochChange(HomeFeedType.ALL_POSTS, refetch, {
    apolloClient,
    getPostIds: () => actionStatPostIdsRef.current
  });

  const virtualFeedItems = useMemo((): ExplorePostFeedVirtualItem[] => {
    return visiblePosts.map((post) => ({
      id: post.id,
      post,
      variant: "post" as const
    }));
  }, [visiblePosts]);

  // Intro rows are injected by PostFeed for every home feed.
  const displayedFeedItems = virtualFeedItems;

  const loading =
    Boolean(accountAddress) &&
    !groupsError &&
    (groupsLoading ||
      (feedAddresses.length > 0 &&
        displayedFeedItems.length === 0 &&
        !postsError &&
        (postsLoading || networkStatus === NetworkStatus.loading)));

  const handleEndReached = useCallback(async () => {
    if (!hasMore || skipPostsQuery) {
      return;
    }

    await fetchNextPage();
  }, [fetchNextPage, hasMore, skipPostsQuery]);

  useFeedTranslationWarmup({
    collectContents: (items: readonly ExploreFeedTranslationRow[]) =>
      collectExploreFeedTranslatableContents(items),
    enabled: Boolean(accountAddress) && feedAddresses.length > 0,
    feedLoading: loading,
    initialBackfillPending: false,
    items: displayedFeedItems,
    locale
  });

  useEffect(() => {
    homeFeedTabCoordinationStore
      .getState()
      .setTabFeedLoading(HomeFeedType.ALL_POSTS, loading);

    return () => {
      homeFeedTabCoordinationStore
        .getState()
        .setTabFeedLoading(HomeFeedType.ALL_POSTS, false);
    };
  }, [loading]);

  const incompleteCacheRefetchAttemptedRef = useRef(false);

  useEffect(() => {
    if (
      incompleteCacheRefetchAttemptedRef.current ||
      skipPostsQuery ||
      rawPosts.length === 0 ||
      feeVisiblePosts.length > 0 ||
      postsLoading ||
      networkStatus !== NetworkStatus.ready
    ) {
      return;
    }

    incompleteCacheRefetchAttemptedRef.current = true;
    void refetch();
  }, [
    feeVisiblePosts.length,
    networkStatus,
    postsLoading,
    rawPosts.length,
    refetch,
    skipPostsQuery
  ]);

  useEffect(() => {
    if (loading || virtualFeedItems.length === 0) {
      return;
    }

    return scheduleIdle(
      () => {
        // Guesses, not needs: a slow or metered line keeps its bandwidth.
        if (shouldSkipNetworkPrefetch()) {
          return;
        }

        prefetchExploreFeedPostSlugs(apolloClient, virtualFeedItems);
      },
      { delayMs: 5000, timeoutMs: 1500 }
    );
  }, [apolloClient, loading, virtualFeedItems]);

  useEffect(() => {
    if (loading || visiblePosts.length === 0) {
      return;
    }

    const cancelMedia = idlePrefetchBelowFoldFeedMedia(visiblePosts);
    const cancelPremium =
      idlePrefetchFeedPremiumTiersFromAnyPosts(visiblePosts);

    return () => {
      cancelMedia?.();
      cancelPremium();
    };
  }, [loading, visiblePosts]);

  const handleShowGroupSuggestions = useCallback((): void => {
    groupSuggestionsRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start"
    });
  }, []);

  const handleJoinedGroup = useCallback((): void => {
    refetchJoinedGroups();
  }, [refetchJoinedGroups]);

  const hasNoJoinedGroups =
    Boolean(accountAddress) && !groupsLoading && feedAddresses.length === 0;

  if (hasNoJoinedGroups) {
    return <PopularCommunitiesList onJoined={handleJoinedGroup} />;
  }

  return (
    <HomePostFeed
      caughtUpAction={{
        label: t("home.feed.caughtUpGroupSuggestions"),
        onClick: handleShowGroupSuggestions
      }}
      caughtUpBelow={
        <div ref={groupSuggestionsRef}>
          <PopularCommunitiesList
            className="mt-3"
            onJoined={handleJoinedGroup}
          />
        </div>
      }
      emptyBelow={
        <PopularCommunitiesList className="mt-3" onJoined={handleJoinedGroup} />
      }
      emptyIcon={<ChatBubbleBottomCenterIcon className="size-icon-3xl" />}
      emptyMessage={t("home.feed.emptyAllPostsMessage")}
      error={groupsError ?? postsError}
      errorTitle={t("home.failedToLoadFeed")}
      flushListTop
      handleEndReached={handleEndReached}
      hasMore={hasMore}
      isFetchingMore={isFetchingMore}
      items={displayedFeedItems}
      kind="for-you"
      loading={loading}
      renderItem={(row) => {
        if (row.variant === "sidebarIntro") {
          return <FeedSidebarIntroCardRow card={row.card} key={row.id} />;
        }

        if (row.variant === "suggestedGroups") {
          return <SuggestedGroupsCarousel key={row.id} />;
        }

        if (
          row.variant === "whoToFollow" ||
          row.variant === "collapsedReposts" ||
          row.variant === "collapsedDuplicateContent"
        ) {
          return null;
        }

        return <SinglePost key={row.id} post={row.post} />;
      }}
    />
  );
};

export default memo(HomeAllPostsRich);
