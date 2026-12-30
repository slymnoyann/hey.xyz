import { NetworkStatus, useApolloClient } from "@apollo/client";
import { ChatBubbleBottomCenterIcon } from "@heroicons/react/24/outline";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SinglePost from "@/components/Post/SinglePost";
import SearchNothingFound from "@/components/Search/SearchNothingFound";
import PostFeed from "@/components/Shared/Post/PostFeed";
import PostsLoading from "@/components/Shared/PostsLoading";
import { feedPostsDocument } from "@/helpers/feedQueryDocuments";
import { isMutedWordFeedPost } from "@/helpers/mutedWords/isMutedWordFeedPost";
import { normalizeSearchQuery } from "@/helpers/normalizeSearchQuery";
import {
  buildSearchPostsRequest,
  buildSearchPostsTagRequest
} from "@/helpers/prefetchSearchPostsQuery";
import {
  readSearchPostsMemory,
  rememberSearchPosts
} from "@/helpers/search/searchPostsMemory";
import { useFeedPostsQuery } from "@/hooks/useFeedPostsQuery";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import { useMutedWordsRevision } from "@/hooks/useMutedWordsRevision";
import { formatTranslation } from "@/i18n/formatTranslation";
import type {
  AnyPostFragment,
  PostsQuery,
  PostsRequest
} from "@/indexer/generated";
import {
  buildSearchRefreshKey,
  useSearchFeedManualRefreshStore
} from "@/store/non-persisted/search/useSearchFeedManualRefreshStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { SearchTabFocus } from "./FeedType";

interface PostsProps {
  filterPost?: (post: AnyPostFragment) => boolean;
  isActive?: boolean;
  /** On the search page: the same words in the other lists. */
  onTabChange?: (type: SearchTabFocus) => void;
  query: string;
}

const EMPTY_SEARCH_POSTS_REQUEST: PostsRequest = {
  filter: { searchQuery: "" }
};

/**
 * Lens full-text search on a common word measured 17–48s, so the old 12s
 * limit showed "Failed to load posts" for searches that were about to
 * answer. The wait is now long enough for those, and a note says why it is
 * slow once it passes a few seconds.
 */
const SEARCH_LOAD_TIMEOUT_MS = 60_000;
const SLOW_SEARCH_NOTICE_MS = 4000;

const Posts = ({
  filterPost,
  isActive = true,
  onTabChange,
  query
}: PostsProps) => {
  const { t } = useLocale();
  const mutedWordsRevision = useMutedWordsRevision();
  const normalizedQuery = useMemo(() => normalizeSearchQuery(query), [query]);
  const request = useMemo(() => buildSearchPostsRequest(query), [query]);
  const isQueryTooShort = Boolean(normalizedQuery) && !request;
  const searchRequest = request ?? EMPTY_SEARCH_POSTS_REQUEST;
  const searchQuery =
    typeof searchRequest.filter?.searchQuery === "string"
      ? searchRequest.filter.searchQuery
      : "";
  const apolloClient = useApolloClient();
  const viewerAddress = useAccountStore().currentAccount?.address ?? "";
  const seededQueryRef = useRef<string | null>(null);
  const rememberedQueryRef = useRef<string | null>(null);

  // A search made in the last 30 minutes (before a reload, or on an earlier
  // visit) is put back into the cache before the query below reads it, so it
  // paints at once instead of waiting on Lens again.
  useMemo(() => {
    if (!request || !searchQuery || !viewerAddress) {
      return;
    }

    const variables = { request };

    try {
      if (apolloClient.readQuery({ query: feedPostsDocument, variables })) {
        return;
      }

      const remembered = readSearchPostsMemory(viewerAddress, searchQuery);

      if (remembered) {
        seededQueryRef.current = searchQuery;
        apolloClient.writeQuery({
          broadcast: false,
          data: remembered as PostsQuery,
          query: feedPostsDocument,
          variables
        });
      }
    } catch {
      // A shape from an older build no longer fits: search normally.
    }
  }, [apolloClient, request, searchQuery, viewerAddress]);

  const virtuaCacheKey = useMemo(
    () => `window-feed:search-${encodeURIComponent(searchQuery)}`,
    [searchQuery]
  );

  const { data, error, fetchMore, loading, networkStatus, refetch } =
    useFeedPostsQuery({
      fetchPolicy: "cache-first",
      nextFetchPolicy: "cache-first",
      notifyOnNetworkStatusChange: true,
      skip: !request,
      variables: { request: searchRequest }
    });
  const fullTextPosts = data?.posts?.items as AnyPostFragment[] | undefined;

  // Posts tagged with the word answer in about a second, while full-text
  // search on a common word can take up to a minute (or fail at Lens's 60s
  // limit). They fill the list until full-text results arrive, and stay if
  // full-text search fails, times out or finds nothing.
  const tagRequest = useMemo(() => buildSearchPostsTagRequest(query), [query]);
  const {
    data: tagData,
    fetchMore: fetchMoreTagged,
    loading: tagLoading,
    networkStatus: tagNetworkStatus
  } = useFeedPostsQuery({
    fetchPolicy: "cache-first",
    nextFetchPolicy: "cache-first",
    notifyOnNetworkStatusChange: true,
    skip: !tagRequest,
    variables: { request: tagRequest ?? EMPTY_SEARCH_POSTS_REQUEST }
  });
  const taggedPosts = tagData?.posts?.items as AnyPostFragment[] | undefined;
  const { refreshEpochByKey } = useSearchFeedManualRefreshStore();
  const searchRefreshEpoch =
    refreshEpochByKey[
      buildSearchRefreshKey(SearchTabFocus.Posts, searchQuery)
    ] ?? 0;
  const [loadTimedOut, setLoadTimedOut] = useState(false);
  const [isSlow, setIsSlow] = useState(false);
  const fullTextSettled =
    Boolean(fullTextPosts) || loadTimedOut || Boolean(error);
  const useTaggedPosts = !fullTextPosts?.length && Boolean(taggedPosts?.length);
  const posts = useMemo(
    () => (useTaggedPosts ? (taggedPosts ?? []) : (fullTextPosts ?? [])),
    [fullTextPosts, taggedPosts, useTaggedPosts]
  );
  const visiblePosts = useMemo(
    () =>
      posts.filter(
        (post) =>
          !isMutedWordFeedPost(post) && (!filterPost || filterPost(post))
      ),
    [filterPost, mutedWordsRevision, posts]
  );
  const pageInfo = data?.posts?.pageInfo;
  const tagPageInfo = tagData?.posts?.pageInfo;
  // While full-text search is still running over tagged posts, hold paging
  // (the list is about to be replaced) and show the bottom spinner instead.
  const hasMore = useTaggedPosts
    ? !fullTextSettled || Boolean(tagPageInfo?.next)
    : Boolean(pageInfo?.next);
  const isFetchingMore = useTaggedPosts
    ? !fullTextSettled || tagNetworkStatus === NetworkStatus.fetchMore
    : networkStatus === NetworkStatus.fetchMore;
  const feedLoading =
    (loading || (Boolean(tagRequest) && tagLoading && !fullTextSettled)) &&
    posts.length === 0 &&
    !loadTimedOut;

  useEffect(() => {
    if (!searchRefreshEpoch) {
      return;
    }

    // A refresh is fresh network data: store it again.
    seededQueryRef.current = null;
    rememberedQueryRef.current = null;
    void refetch();
  }, [refetch, searchQuery, searchRefreshEpoch]);

  useEffect(() => {
    if (!loading || fullTextPosts) {
      setLoadTimedOut(false);
      setIsSlow(false);
      return;
    }

    const slowTimer = window.setTimeout(() => {
      setIsSlow(true);
    }, SLOW_SEARCH_NOTICE_MS);
    const timer = window.setTimeout(() => {
      setLoadTimedOut(true);
    }, SEARCH_LOAD_TIMEOUT_MS);

    return () => {
      window.clearTimeout(slowTimer);
      window.clearTimeout(timer);
    };
  }, [fullTextPosts, loading, searchQuery]);

  const handleEndReached = useCallback(async () => {
    if (useTaggedPosts) {
      if (!fullTextSettled || !tagPageInfo?.next || tagLoading || !tagRequest) {
        return;
      }

      await fetchMoreTagged({
        variables: { request: { ...tagRequest, cursor: tagPageInfo.next } }
      });
      return;
    }

    if (loadTimedOut || !hasMore || !pageInfo?.next || loading) {
      return;
    }

    await fetchMore({
      variables: {
        request: { ...searchRequest, cursor: pageInfo.next }
      }
    });
  }, [
    fetchMore,
    fetchMoreTagged,
    fullTextSettled,
    hasMore,
    loadTimedOut,
    loading,
    pageInfo?.next,
    searchRequest,
    tagLoading,
    tagPageInfo?.next,
    tagRequest,
    useTaggedPosts
  ]);

  // Keep the first page of a search that came from the network, so the same
  // search after a reload is instant. Later pages are not stored: their
  // cursors belong to this visit.
  useEffect(() => {
    if (
      !data ||
      loading ||
      !viewerAddress ||
      !searchQuery ||
      (data.posts?.items?.length ?? 0) > 10 ||
      seededQueryRef.current === searchQuery ||
      rememberedQueryRef.current === searchQuery
    ) {
      return;
    }

    rememberedQueryRef.current = searchQuery;
    rememberSearchPosts(viewerAddress, searchQuery, data);
  }, [data, loading, searchQuery, viewerAddress]);

  const handleRetry = useCallback(() => {
    setLoadTimedOut(false);
    seededQueryRef.current = null;
    rememberedQueryRef.current = null;
    void refetch();
  }, [refetch]);

  useMainColumnScrollLock(isActive && Boolean(normalizedQuery), feedLoading, {
    hasContent: visiblePosts.length > 0
  });

  const showTimedOut = loadTimedOut && visiblePosts.length === 0;
  const isWaitingForMore = hasMore && (useTaggedPosts || !loadTimedOut);

  if (
    onTabChange &&
    normalizedQuery &&
    visiblePosts.length === 0 &&
    !feedLoading &&
    !showTimedOut &&
    !isWaitingForMore &&
    (isQueryTooShort || !error)
  ) {
    return (
      <SearchNothingFound
        feedType={SearchTabFocus.Posts}
        message={
          isQueryTooShort
            ? t("search.validation.queryMinLength")
            : formatTranslation(t("search.noPosts"), { query: normalizedQuery })
        }
        onTabChange={onTabChange}
      />
    );
  }

  return (
    <PostFeed
      emptyAction={
        showTimedOut
          ? {
              label: t("common.retry"),
              onClick: handleRetry
            }
          : undefined
      }
      emptyIcon={<ChatBubbleBottomCenterIcon className="size-icon-3xl" />}
      emptyMessage={
        showTimedOut ? (
          <span>{t("search.failedLoadPosts")}</span>
        ) : isQueryTooShort ? (
          <span>{t("search.validation.queryMinLength")}</span>
        ) : (
          <span>
            {formatTranslation(t("search.noPosts"), { query: normalizedQuery })}
          </span>
        )
      }
      error={isQueryTooShort || visiblePosts.length > 0 ? undefined : error}
      errorTitle={t("search.failedLoadPosts")}
      flushListTop
      handleEndReached={handleEndReached}
      hasMore={isWaitingForMore}
      isActive={isActive}
      isFetchingMore={isFetchingMore && (useTaggedPosts || !loadTimedOut)}
      items={showTimedOut ? [] : visiblePosts}
      loading={feedLoading}
      loadingPlaceholder={
        isSlow ? (
          <div>
            <p
              aria-live="polite"
              className="px-5 pt-3 pb-1 text-sm text-text-secondary"
            >
              {t("search.slowPostsSearch")}
            </p>
            <PostsLoading />
          </div>
        ) : undefined
      }
      renderItem={(post) => <SinglePost key={post.id} post={post} />}
      virtuaCacheKey={virtuaCacheKey}
    />
  );
};

export default Posts;
