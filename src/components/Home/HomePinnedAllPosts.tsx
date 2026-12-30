import { NetworkStatus, useApolloClient } from "@apollo/client";
import { ChatBubbleBottomCenterIcon } from "@heroicons/react/24/outline";
import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import SinglePost from "@/components/Post/SinglePost";
import PostFeed from "@/components/Shared/Post/PostFeed";
import { useHomeKeepAliveVisible } from "@/context/HomeKeepAliveContext";
import { buildGlobalAllPostsRequest } from "@/helpers/buildGlobalAllPostsRequest";
import { ensureLeaderboardExclusionsLoaded } from "@/helpers/ensureLeaderboardExclusionsLoaded";
import { filterAllPostsFeedPosts } from "@/helpers/filterAllPostsFeedPosts";
import { isLeaderboardExclusionResolved } from "@/helpers/leaderboardExclusionSnapshot";
import { HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY } from "@/helpers/navigation/captureVisibleFeedAnchor";
import { collectFeedPostActionStatIds } from "@/helpers/refetchFeedPostActionStats";
import { useAllPostsPremiumAuthorEligibility } from "@/hooks/useAllPostsPremiumAuthorEligibility";
import { useFeedPostsQuery } from "@/hooks/useFeedPostsQuery";
import useFeedUnderflowBackfill from "@/hooks/useFeedUnderflowBackfill";
import { useLeaderboardExclusionRevision } from "@/hooks/useLeaderboardExclusionRevision";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import { useMutedWordsRevision } from "@/hooks/useMutedWordsRevision";
import usePinnedHomeTabSoftRefresh from "@/hooks/usePinnedHomeTabSoftRefresh";
import type { AnyPostFragment } from "@/indexer/generated";

const isPinnedAllPostsNetworkBusy = (networkStatus: NetworkStatus): boolean =>
  networkStatus === NetworkStatus.loading ||
  networkStatus === NetworkStatus.setVariables ||
  networkStatus === NetworkStatus.refetch ||
  networkStatus === NetworkStatus.fetchMore;

const HomePinnedAllPosts = () => {
  const { t } = useLocale();
  const apolloClient = useApolloClient();
  const isHomeVisible = useHomeKeepAliveVisible();
  useEffect(() => {
    void ensureLeaderboardExclusionsLoaded();
  }, []);
  const exclusionRevision = useLeaderboardExclusionRevision();
  const mutedWordsRevision = useMutedWordsRevision();
  const isExclusionResolved = isLeaderboardExclusionResolved();
  const {
    eligiblePremiumAuthors,
    isPending: isPremiumGatePending,
    requirePremiumAuthor
  } = useAllPostsPremiumAuthorEligibility();
  const request = useMemo(() => buildGlobalAllPostsRequest(), []);

  const { data, error, fetchMore, loading, networkStatus, refetch } =
    useFeedPostsQuery({
      fetchPolicy: "cache-and-network",
      notifyOnNetworkStatusChange: true,
      variables: { request }
    });

  const posts = (data?.posts?.items ?? []) as AnyPostFragment[];
  const pageInfo = data?.posts?.pageInfo;
  const hasMore = Boolean(pageInfo?.next);
  const isFetchingMore = networkStatus === NetworkStatus.fetchMore;

  const handleEndReached = useCallback(async () => {
    if (!hasMore || !pageInfo?.next) {
      return;
    }

    await fetchMore({
      variables: {
        request: { ...request, cursor: pageInfo.next }
      }
    });
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  const handleRetry = useCallback(() => {
    void refetch();
  }, [refetch]);

  const visiblePosts = useMemo(
    () =>
      filterAllPostsFeedPosts(posts, {
        eligiblePremiumAuthors,
        premiumGatePending: isPremiumGatePending,
        requirePremiumAuthor
      }),
    [
      eligiblePremiumAuthors,
      exclusionRevision,
      isPremiumGatePending,
      mutedWordsRevision,
      posts,
      requirePremiumAuthor
    ]
  );

  const actionStatPostIdsRef = useRef<string[]>([]);
  actionStatPostIdsRef.current = collectFeedPostActionStatIds(visiblePosts);

  usePinnedHomeTabSoftRefresh(HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY, refetch, {
    apolloClient,
    getPostIds: () => actionStatPostIdsRef.current
  });

  const { isUnderflowNeeded } = useFeedUnderflowBackfill({
    enabled: !error && !isPremiumGatePending,
    fetchNextPage: handleEndReached,
    hasMoreRaw: hasMore,
    isFetchingMore,
    isLoading: loading && posts.length === 0,
    rawCount: posts.length,
    visibleCount: visiblePosts.length
  });

  const feedLoading =
    visiblePosts.length === 0 &&
    !error &&
    (isPinnedAllPostsNetworkBusy(networkStatus) ||
      isUnderflowNeeded ||
      !isExclusionResolved ||
      isPremiumGatePending);

  useMainColumnScrollLock(true, feedLoading, {
    hasContent: visiblePosts.length > 0
  });

  return (
    <PostFeed
      emptyIcon={<ChatBubbleBottomCenterIcon className="size-icon-3xl" />}
      emptyMessage={t("home.feed.emptyPinnedAllPostsMessage")}
      error={error}
      errorTitle={t("home.failedToLoadFeed")}
      flushListTop
      handleEndReached={handleEndReached}
      hasMore={hasMore}
      isActive={isHomeVisible}
      isFetchingMore={isFetchingMore}
      items={visiblePosts}
      loading={feedLoading}
      onRetry={handleRetry}
      renderItem={(post) => <SinglePost key={post.id} post={post} />}
      virtuaCacheKey={HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY}
    />
  );
};

export default memo(HomePinnedAllPosts);
