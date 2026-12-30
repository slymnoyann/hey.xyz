import { NetworkStatus, useApolloClient } from "@apollo/client";
import { ChatBubbleBottomCenterIcon } from "@heroicons/react/24/outline";
import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import PinnedBadge from "@/components/Post/PinnedBadge";
import SinglePost from "@/components/Post/SinglePost";
import PostFeed from "@/components/Shared/Post/PostFeed";
import PullToRefreshIndicator from "@/components/Shared/PullToRefreshIndicator";
import MediaGridShimmer from "@/components/Shared/Shimmer/MediaGridShimmer";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import { AccountFeedType } from "@/data/enums";
import {
  buildAccountFeedPostsRequest,
  resolveAccountFeedQueryVariant,
  resolveAccountFeedSearchQuery
} from "@/helpers/buildAccountFeedPostsRequest";
import { evictPostsListForRequest } from "@/helpers/evictPostsListForRequest";
import { resolveFeedPostsDocument } from "@/helpers/feedQueryDocuments";
import { removeFeedScrollAnchor } from "@/helpers/feedScrollAnchor";
import { filterVisibleProfileFeedAnyPosts } from "@/helpers/filterVisibleProfileFeed";
import { warmFirstLinkPreviews } from "@/helpers/firstLinkPreviews";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import {
  clearActiveProfileFeedKey,
  setActiveProfileFeedKey
} from "@/helpers/navigation/activeProfileFeedKey";
import { isRepost } from "@/helpers/postHelpers";
import { idlePrefetchBelowFoldFeedMedia } from "@/helpers/prefetchPostFeedMedia";
import { idlePrefetchFeedPremiumTiersFromAnyPosts } from "@/helpers/prefetchPremiumTiers";
import { profileFeedVirtuaCacheKey } from "@/helpers/profileTabScrollMemory";
import { resolveProfileFeedBulkReactionPostId } from "@/helpers/resolveProfileFeedBulkReactionPostId";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { collectAccountFeedTranslatableContents } from "@/helpers/translate/collectAccountFeedTranslatableContents";
import { useFeedPostsQuery } from "@/hooks/useFeedPostsQuery";
import useFeedTranslationWarmup from "@/hooks/useFeedTranslationWarmup";
import useFeedUnderflowBackfill from "@/hooks/useFeedUnderflowBackfill";
import { useLocale } from "@/hooks/useLocale";
import { useMutedWordsRevision } from "@/hooks/useMutedWordsRevision";
import usePinnedPostGate from "@/hooks/usePinnedPostGate";
import { usePinnedProfilePost } from "@/hooks/usePinnedProfilePost";
import usePostFeedInfiniteScroll from "@/hooks/usePostFeedInfiniteScroll";
import usePullToRefresh from "@/hooks/usePullToRefresh";
import useRegisterMediaLightboxFeed from "@/hooks/useRegisterMediaLightboxFeed";
import type { TranslationKey } from "@/i18n/createTranslator";
import type { AnyPostFragment, PostsRequest } from "@/indexer/generated";
import {
  buildAccountFeedRefreshKey,
  useAccountFeedManualRefreshStore
} from "@/store/non-persisted/account/useAccountFeedManualRefreshStore";
import type { PendingPublicationScope } from "@/store/non-persisted/post/usePendingPublicationsStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const DiscussionFeedThread = lazy(() =>
  firstScreenModule(
    "DiscussionFeedThread",
    () => import("@/components/Post/DiscussionFeedThread")
  )
);
const AccountMediaGrid = lazy(() =>
  firstScreenModule("AccountMediaGrid", () => import("./AccountMediaGrid"))
);

interface AccountFeedProps {
  username: string;
  address: string;
  /** The profile route is on screen (false while a post overlay covers it). */
  isRouteVisible?: boolean;
  /** This tab is the selected one. */
  isTabSelected?: boolean;
  /** Feed-tab posts were already in Apollo before this visit. */
  hadWarmFeedCache?: boolean;
  searchQuery?: string;
  type:
    | AccountFeedType.Collects
    | AccountFeedType.Feed
    | AccountFeedType.Media
    | AccountFeedType.Replies;
}

const EMPTY_MESSAGE_KEYS: Record<AccountFeedType, TranslationKey> = {
  [AccountFeedType.Feed]: "account.feed.emptyFeed",
  [AccountFeedType.Media]: "account.feed.emptyMedia",
  [AccountFeedType.Replies]: "account.feed.emptyReplies",
  [AccountFeedType.Collects]: "account.feed.emptyCollected"
};

const collectAccountFeedContents = (
  items: readonly AnyPostFragment[],
  isRepliesFeed: boolean
): readonly string[] =>
  collectAccountFeedTranslatableContents(items, { isRepliesFeed });

const AccountFeed = ({
  username,
  address,
  hadWarmFeedCache = false,
  isRouteVisible = true,
  isTabSelected = true,
  searchQuery = "",
  type
}: AccountFeedProps) => {
  const { locale, t } = useLocale();
  const mutedWordsRevision = useMutedWordsRevision();
  const { currentAccount } = useAccountStore();
  const viewerKey = currentAccount?.address ?? "anon";
  const normalizedSearchQuery = resolveAccountFeedSearchQuery(searchQuery);
  const virtuaCacheKey = profileFeedVirtuaCacheKey(
    viewerKey,
    address,
    type,
    normalizedSearchQuery
  );
  const isActive = isRouteVisible && isTabSelected;

  // Pre-navigation capture reads this to snapshot scroll before a post opens.
  useEffect(() => {
    if (!isActive) {
      return;
    }

    setActiveProfileFeedKey(virtuaCacheKey);
    return () => clearActiveProfileFeedKey(virtuaCacheKey);
  }, [isActive, virtuaCacheKey]);

  const getEmptyMessage = () => {
    if (normalizedSearchQuery) {
      return (
        <span>
          {t("account.feed.searchEmpty")}{" "}
          <b>&ldquo;{normalizedSearchQuery}&rdquo;</b>
        </span>
      );
    }

    const key = EMPTY_MESSAGE_KEYS[type];
    return key ? t(key) : "";
  };

  const request = useMemo<PostsRequest>(
    () => buildAccountFeedPostsRequest(address, type, normalizedSearchQuery),
    [address, normalizedSearchQuery, type]
  );
  const apolloClient = useApolloClient();

  const isRepliesFeed = type === AccountFeedType.Replies;
  const isMediaFeed = type === AccountFeedType.Media;
  const shouldShowPin = type === AccountFeedType.Feed && !normalizedSearchQuery;
  const feedPolicyKey = `${address}:${type}:${normalizedSearchQuery}`;
  const feedPolicyRef = useRef<{ fromCache: boolean; key: string } | null>(
    null
  );

  if (!feedPolicyRef.current || feedPolicyRef.current.key !== feedPolicyKey) {
    let fromCache = false;

    if (!isRepliesFeed && address) {
      try {
        fromCache = Boolean(
          apolloClient.readQuery({
            query: resolveFeedPostsDocument(
              resolveAccountFeedQueryVariant(type)
            ),
            variables: { request }
          })?.posts
        );
      } catch {
        fromCache = false;
      }
    }

    feedPolicyRef.current = { fromCache, key: feedPolicyKey };
  }

  const paintFromCache = feedPolicyRef.current.fromCache;
  const {
    isLoading: isPinnedLoading,
    post: pinnedPost,
    refetch: refetchPinnedPost
  } = usePinnedProfilePost(address, { enabled: shouldShowPin });
  const mainColumnScrollRef = useActiveScrollContainerRef();
  const paintFromWarmCache =
    hadWarmFeedCache &&
    paintFromCache &&
    type === AccountFeedType.Feed &&
    !normalizedSearchQuery;

  const { data, error, fetchMore, loading, networkStatus, refetch } =
    useFeedPostsQuery({
      // Replies always hit the network. Cached Feed/Media paint immediately.
      // A visit that already had the Feed tab cached refreshes once after idle.
      fetchPolicy: isRepliesFeed
        ? "network-only"
        : paintFromCache
          ? "cache-first"
          : "cache-and-network",
      nextFetchPolicy: isRepliesFeed ? "network-only" : "cache-first",
      notifyOnNetworkStatusChange: isActive,
      skip: !address,
      variables: { request },
      variant: resolveAccountFeedQueryVariant(type)
    });
  const { refreshEpochByKey } = useAccountFeedManualRefreshStore();
  const accountRefreshEpoch =
    refreshEpochByKey[buildAccountFeedRefreshKey(address, type)] ?? 0;
  const wasActiveRef = useRef(false);
  // Starts false so a first mount is never mistaken for an overlay resume.
  const wasTabSelectedRef = useRef(false);
  const lastHandledRefreshEpochRef = useRef(0);
  const didInitialNetworkRef = useRef(false);
  const repliesRefetchGenerationRef = useRef(0);
  const warmRefreshKeyRef = useRef("");
  const [hideStaleRepliesList, setHideStaleRepliesList] = useState(false);

  // Replies are read anew on every visit: an old saved position means nothing.
  // Only that is dropped when the tab opens. Scrolling the page to its top as
  // well moved the tab bar 500px away from the finger that had just tapped it.
  const dropRepliesAnchor = useCallback(() => {
    if (isRepliesFeed) {
      removeFeedScrollAnchor(virtuaCacheKey);
    }
  }, [isRepliesFeed, virtuaCacheKey]);

  const resetRepliesScrollToTop = useCallback(() => {
    if (!isRepliesFeed) {
      return;
    }

    dropRepliesAnchor();
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null, "auto");
  }, [dropRepliesAnchor, isRepliesFeed, mainColumnScrollRef]);

  const refetchAccountFeed = useCallback(async () => {
    const refetchGeneration = ++repliesRefetchGenerationRef.current;

    if (isRepliesFeed) {
      didInitialNetworkRef.current = true;
      setHideStaleRepliesList(true);
      resetRepliesScrollToTop();
      evictPostsListForRequest(apolloClient.cache, request);
    }

    try {
      await Promise.all([
        refetch(),
        shouldShowPin ? refetchPinnedPost() : Promise.resolve()
      ]);
    } finally {
      if (
        isRepliesFeed &&
        refetchGeneration === repliesRefetchGenerationRef.current
      ) {
        setHideStaleRepliesList(false);
        resetRepliesScrollToTop();
      }
    }
  }, [
    apolloClient.cache,
    isRepliesFeed,
    refetch,
    refetchPinnedPost,
    request,
    resetRepliesScrollToTop,
    shouldShowPin
  ]);

  useEffect(() => {
    const becameActive = isActive && !wasActiveRef.current;
    // Only the route visibility flipped: a post overlay opened over this tab
    // and then closed. That is a resume, not a re-entry.
    const resumedFromOverlay = becameActive && wasTabSelectedRef.current;
    wasActiveRef.current = isActive;
    wasTabSelectedRef.current = isTabSelected;

    if (!isActive) {
      setHideStaleRepliesList(false);
      return;
    }

    const epochChanged =
      accountRefreshEpoch > 0 &&
      accountRefreshEpoch !== lastHandledRefreshEpochRef.current;

    if (epochChanged) {
      lastHandledRefreshEpochRef.current = accountRefreshEpoch;
      didInitialNetworkRef.current = true;

      // Fresh Replies mount already has network-only in flight — avoid double fetch.
      if (becameActive) {
        dropRepliesAnchor();
        return;
      }

      void refetchAccountFeed();
      return;
    }

    if (!becameActive) {
      return;
    }

    // First mount already requested with network-only.
    if (!didInitialNetworkRef.current) {
      didInitialNetworkRef.current = true;
      dropRepliesAnchor();
      return;
    }

    // Coming back from a post overlay: keep the list and the reader's place.
    // Refetching here would blank the list and snap Replies back to the head.
    if (resumedFromOverlay) {
      return;
    }

    // Re-entering the tab: force a fresh network read.
    void refetchAccountFeed();
  }, [
    accountRefreshEpoch,
    dropRepliesAnchor,
    isActive,
    isTabSelected,
    refetchAccountFeed
  ]);

  useEffect(() => {
    if (!isActive || !paintFromWarmCache) {
      return;
    }

    const refreshKey = `${address}:${type}:${normalizedSearchQuery}`;

    if (warmRefreshKeyRef.current === refreshKey) {
      return;
    }

    return scheduleIdle(
      () => {
        warmRefreshKeyRef.current = refreshKey;
        void refetch();
      },
      { delayMs: 1500, timeoutMs: 4000 }
    );
  }, [
    address,
    isActive,
    normalizedSearchQuery,
    paintFromWarmCache,
    refetch,
    type
  ]);

  const posts = data?.posts?.items as AnyPostFragment[] | undefined;
  const { isHeld: isHeldForPin, isMissed: isPinMissed } = usePinnedPostGate({
    hasPosts: Boolean(posts?.length),
    isPinPending: shouldShowPin && isPinnedLoading,
    listKey: `${address}:${shouldShowPin}`
  });
  const displayPinnedPost = shouldShowPin && !isPinMissed ? pinnedPost : null;
  const pageInfo = data?.posts?.pageInfo;
  const hasMore = Boolean(pageInfo?.next);

  const safePosts = (posts ?? []) as AnyPostFragment[];

  const shouldApplyProfileVisibilityFilter = type !== AccountFeedType.Collects;

  const feedItems = useMemo(
    () =>
      shouldApplyProfileVisibilityFilter
        ? filterVisibleProfileFeedAnyPosts(safePosts)
        : safePosts,
    [mutedWordsRevision, safePosts, shouldApplyProfileVisibilityFilter]
  );

  // The rows are waiting for the pinned post; their link cards get ready in the
  // same time instead of after it.
  useEffect(() => {
    if (isHeldForPin) {
      warmFirstLinkPreviews(feedItems);
    }
  }, [feedItems, isHeldForPin]);

  const fetchNextPage = useCallback(async () => {
    if (!pageInfo?.next) {
      return;
    }

    await fetchMore({
      variables: {
        request: { ...request, cursor: pageInfo.next }
      }
    });
  }, [fetchMore, pageInfo?.next, request]);

  const isFetchingMore = networkStatus === NetworkStatus.fetchMore;
  const isInitialLoading = loading && !isFetchingMore;

  // Replies: never paint a list while a network round-trip is in flight.
  const repliesNetworkPending = isRepliesFeed && isInitialLoading;
  const visibleFeedItems = useMemo(() => {
    if (hideStaleRepliesList || repliesNetworkPending || isHeldForPin) {
      return [];
    }

    if (!displayPinnedPost) {
      return feedItems;
    }

    const withoutPinned = feedItems.filter((item) => {
      if (item.id === displayPinnedPost.id) {
        return false;
      }

      return isRepost(item) ? item.repostOf?.id !== displayPinnedPost.id : true;
    });

    return [displayPinnedPost, ...withoutPinned];
  }, [
    displayPinnedPost,
    feedItems,
    hideStaleRepliesList,
    isHeldForPin,
    repliesNetworkPending
  ]);
  const gateLoading =
    hideStaleRepliesList ||
    repliesNetworkPending ||
    isHeldForPin ||
    (loading && visibleFeedItems.length === 0);

  useEffect(() => {
    if (
      !isActive ||
      isMediaFeed ||
      gateLoading ||
      visibleFeedItems.length === 0
    ) {
      return;
    }

    const cancelMedia = idlePrefetchBelowFoldFeedMedia(visibleFeedItems);
    const cancelPremium =
      idlePrefetchFeedPremiumTiersFromAnyPosts(visibleFeedItems);

    return () => {
      cancelMedia?.();
      cancelPremium();
    };
  }, [gateLoading, isActive, isMediaFeed, visibleFeedItems]);

  const { resetBackfillAttempts } = useFeedUnderflowBackfill({
    enabled:
      isActive && shouldApplyProfileVisibilityFilter && !hideStaleRepliesList,
    fetchNextPage,
    hasMoreRaw: hasMore,
    isActive,
    isFetchingMore,
    isLoading: isInitialLoading || hideStaleRepliesList,
    rawCount: safePosts.length,
    visibleCount: feedItems.length
  });

  const handleEndReached = useCallback(async () => {
    resetBackfillAttempts();
    await fetchNextPage();
  }, [fetchNextPage, resetBackfillAttempts]);

  useFeedTranslationWarmup({
    collectContents: (items) =>
      collectAccountFeedContents(items, isRepliesFeed),
    enabled: isActive && !isMediaFeed && !hideStaleRepliesList,
    feedLoading: gateLoading,
    initialBackfillPending: false,
    items: visibleFeedItems,
    locale
  });

  const fallbackPtrRef = useRef<HTMLElement | null>(null);
  const { pullDistance, isRefreshing: ptrRefreshing } = usePullToRefresh({
    enabled: isActive && Boolean(mainColumnScrollRef) && !gateLoading,
    onRefresh: () => {
      void refetchAccountFeed();
    },
    targetRef: mainColumnScrollRef ?? fallbackPtrRef
  });

  const { loadMoreSentinelRef } = usePostFeedInfiniteScroll({
    handleEndReached,
    hasMore: hasMore && !hideStaleRepliesList,
    isLoadingMore: isFetchingMore,
    scrollRootRef: mainColumnScrollRef ?? undefined
  });

  useRegisterMediaLightboxFeed({
    isActive: isActive && isMediaFeed,
    items: visibleFeedItems,
    onNearEnd: () => {
      void handleEndReached();
    },
    sourceId: virtuaCacheKey
  });

  const getBulkReactionPostId = useCallback(
    (post: AnyPostFragment) => resolveProfileFeedBulkReactionPostId(post),
    []
  );

  const isOwnProfile =
    Boolean(currentAccount?.address) &&
    currentAccount?.address.toLowerCase() === address.toLowerCase();
  const pendingScope = useMemo<PendingPublicationScope | undefined>(
    () =>
      isOwnProfile &&
      !normalizedSearchQuery &&
      (type === AccountFeedType.Feed || type === AccountFeedType.Replies)
        ? {
            address,
            replies: type === AccountFeedType.Replies,
            type: "account"
          }
        : undefined,
    [address, isOwnProfile, normalizedSearchQuery, type]
  );

  const emptyMessage = normalizedSearchQuery ? (
    <div>{getEmptyMessage()}</div>
  ) : (
    <div>
      <b className="mr-1">{username}</b>
      <span>{getEmptyMessage()}</span>
    </div>
  );

  if (isMediaFeed) {
    return (
      <Suspense fallback={<MediaGridShimmer />}>
        <AccountMediaGrid
          emptyMessage={emptyMessage}
          error={error}
          errorTitle={t("account.feed.failedToLoad")}
          feedItems={visibleFeedItems}
          isFetchingMore={isFetchingMore}
          loading={gateLoading}
          loadMoreSentinelRef={loadMoreSentinelRef}
          ptrRefreshing={ptrRefreshing}
          pullDistance={pullDistance}
        />
      </Suspense>
    );
  }

  return (
    <div className="relative">
      <PullToRefreshIndicator
        isRefreshing={ptrRefreshing}
        pullDistance={pullDistance}
      />
      <PostFeed
        embeddedInProfileShell
        emptyIcon={<ChatBubbleBottomCenterIcon className="size-icon-3xl" />}
        emptyMessage={emptyMessage}
        error={error}
        errorTitle={t("account.feed.failedToLoad")}
        flushListTop
        getBulkReactionPostId={getBulkReactionPostId}
        handleEndReached={handleEndReached}
        hasMore={hasMore}
        isActive={isActive}
        isFetchingMore={isFetchingMore}
        items={visibleFeedItems}
        loading={gateLoading}
        pendingScope={pendingScope}
        renderItem={(post) =>
          isRepliesFeed ? (
            <Suspense fallback={null} key={post.id}>
              <DiscussionFeedThread post={post} />
            </Suspense>
          ) : (
            <SinglePost
              key={post.id}
              leadingSlot={
                displayPinnedPost && post.id === displayPinnedPost.id ? (
                  <PinnedBadge />
                ) : null
              }
              post={post}
            />
          )
        }
        virtuaCacheKey={virtuaCacheKey}
      />
    </div>
  );
};

export default memo(AccountFeed);
