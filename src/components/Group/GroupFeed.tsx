import { NetworkStatus, useApolloClient } from "@apollo/client";
import { ChatBubbleBottomCenterIcon } from "@heroicons/react/24/outline";
import { lazy, Suspense, useCallback, useMemo, useRef } from "react";
import AccountMediaGrid from "@/components/Account/AccountMediaGrid";
import SinglePost from "@/components/Post/SinglePost";
import PostFeed from "@/components/Shared/Post/PostFeed";
import MediaGridShimmer from "@/components/Shared/Shimmer/MediaGridShimmer";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { GroupProfileFeedType } from "@/data/enums";
import {
  buildGroupFeedPostsRequest,
  resolveGroupFeedQueryVariant
} from "@/helpers/buildGroupFeedPostsRequest";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import { isGroupBannedFeedPost } from "@/helpers/isGroupBannedFeedPost";
import { isMutedWordFeedPost } from "@/helpers/mutedWords/isMutedWordFeedPost";
import { groupFeedVirtuaCacheKey } from "@/helpers/navigation/captureVisibleFeedAnchor";
import { collectFeedPostActionStatIds } from "@/helpers/refetchFeedPostActionStats";
import { shouldHideV2EraV1OriginalFromFeeds } from "@/helpers/shouldHideV2EraV1OriginalFromFeeds";
import { useFeedPostsQuery } from "@/hooks/useFeedPostsQuery";
import { useGroupBannedAuthorAddresses } from "@/hooks/useGroupBannedAuthorAddresses";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import { useMutedWordsRevision } from "@/hooks/useMutedWordsRevision";
import usePinnedHomeTabSoftRefresh from "@/hooks/usePinnedHomeTabSoftRefresh";
import usePostFeedInfiniteScroll from "@/hooks/usePostFeedInfiniteScroll";
import useRegisterMediaLightboxFeed from "@/hooks/useRegisterMediaLightboxFeed";
import { useSocialPaymentFeeFilteredAnyPosts } from "@/hooks/useSocialPaymentFeeFilteredFeeds";
import type { TranslationKey } from "@/i18n/createTranslator";
import type { AnyPostFragment } from "@/indexer/generated";
import type { PendingPublicationScope } from "@/store/non-persisted/post/usePendingPublicationsStore";

const DiscussionFeedThread = lazy(() =>
  firstScreenModule(
    "DiscussionFeedThread",
    () => import("@/components/Post/DiscussionFeedThread")
  )
);

interface GroupFeedProps {
  feed: string;
  groupAddress?: string | null;
  isActive?: boolean;
  type?: GroupProfileFeedType;
}

const EMPTY_MESSAGE_KEYS: Record<GroupProfileFeedType, TranslationKey> = {
  [GroupProfileFeedType.Feed]: "group.feed.emptyFeed",
  [GroupProfileFeedType.Media]: "group.feed.emptyMedia",
  [GroupProfileFeedType.Replies]: "group.feed.emptyReplies"
};

const GroupFeed = ({
  feed,
  groupAddress,
  isActive = true,
  type = GroupProfileFeedType.Feed
}: GroupFeedProps) => {
  const { t } = useLocale();
  const apolloClient = useApolloClient();
  const mutedWordsRevision = useMutedWordsRevision();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const isRepliesFeed = type === GroupProfileFeedType.Replies;
  const isMediaFeed = type === GroupProfileFeedType.Media;

  const virtuaCacheKey = useMemo(
    () => groupFeedVirtuaCacheKey(feed, type),
    [feed, type]
  );

  const request = useMemo(
    () => buildGroupFeedPostsRequest(feed, type),
    [feed, type]
  );

  const { data, error, fetchMore, loading, networkStatus, refetch } =
    useFeedPostsQuery({
      fetchPolicy: "cache-and-network",
      notifyOnNetworkStatusChange: true,
      skip: !feed,
      variables: { request },
      variant: resolveGroupFeedQueryVariant(type)
    });
  const bannedAuthorAddresses = useGroupBannedAuthorAddresses(groupAddress);

  const posts = data?.posts?.items as AnyPostFragment[] | undefined;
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

  const filteredPosts = useMemo(
    () =>
      (posts ?? []).filter(
        (post) =>
          !post.author.operations?.hasBlockedMe &&
          !post.author.operations?.isBlockedByMe &&
          !shouldHideV2EraV1OriginalFromFeeds(post) &&
          !isGroupBannedFeedPost(post, bannedAuthorAddresses) &&
          !isMutedWordFeedPost(post)
      ),
    [bannedAuthorAddresses, mutedWordsRevision, posts]
  );

  const { visiblePosts: feeVisiblePosts } = useSocialPaymentFeeFilteredAnyPosts(
    filteredPosts as AnyPostFragment[]
  );

  const actionStatPostIdsRef = useRef<string[]>([]);
  actionStatPostIdsRef.current = collectFeedPostActionStatIds(feeVisiblePosts);

  usePinnedHomeTabSoftRefresh(virtuaCacheKey, refetch, {
    apolloClient,
    getPostIds: () => actionStatPostIdsRef.current
  });

  const feedLoading = loading && feeVisiblePosts.length === 0;

  const { loadMoreSentinelRef } = usePostFeedInfiniteScroll({
    handleEndReached,
    hasMore,
    isLoadingMore: isFetchingMore,
    scrollRootRef: mainColumnScrollRef ?? undefined
  });

  useRegisterMediaLightboxFeed({
    isActive: isMediaFeed,
    items: feeVisiblePosts,
    onNearEnd: () => {
      void handleEndReached();
    },
    sourceId: virtuaCacheKey
  });

  useMainColumnScrollLock(Boolean(feed), feedLoading, {
    hasContent: feeVisiblePosts.length > 0
  });

  const emptyMessage = t(EMPTY_MESSAGE_KEYS[type]);
  const pendingScope = useMemo<PendingPublicationScope | undefined>(
    () =>
      type === GroupProfileFeedType.Feed && feed
        ? { feedAddress: feed, type: "group" }
        : undefined,
    [feed, type]
  );

  if (isMediaFeed) {
    return (
      <Suspense fallback={<MediaGridShimmer />}>
        <AccountMediaGrid
          emptyMessage={emptyMessage}
          error={error}
          errorTitle={t("group.feed.failedToLoad")}
          feedItems={feeVisiblePosts}
          isFetchingMore={isFetchingMore}
          loading={feedLoading}
          loadMoreSentinelRef={loadMoreSentinelRef}
          ptrRefreshing={false}
          pullDistance={0}
        />
      </Suspense>
    );
  }

  return (
    <PostFeed
      embeddedInProfileShell
      emptyIcon={<ChatBubbleBottomCenterIcon className="size-icon-3xl" />}
      emptyMessage={emptyMessage}
      error={error}
      errorTitle={t("group.feed.failedToLoad")}
      flushListTop
      handleEndReached={handleEndReached}
      hasMore={hasMore}
      isActive={isActive}
      isFetchingMore={isFetchingMore}
      items={feeVisiblePosts}
      loading={feedLoading}
      pendingScope={pendingScope}
      renderItem={(post) =>
        isRepliesFeed ? (
          <Suspense fallback={null} key={post.id}>
            <DiscussionFeedThread post={post} />
          </Suspense>
        ) : (
          <SinglePost key={post.id} post={post} />
        )
      }
      virtuaCacheKey={virtuaCacheKey}
    />
  );
};

export default GroupFeed;
