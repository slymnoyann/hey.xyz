import { BookmarkIcon } from "@heroicons/react/24/outline";
import { useCallback, useMemo } from "react";
import SinglePost from "@/components/Post/SinglePost";
import PostFeed from "@/components/Shared/Post/PostFeed";
import { isAnyPostPublicationFromHeyApp } from "@/helpers/isPublicationFromHeyApp";
import { shouldHideV2EraV1OriginalFromFeeds } from "@/helpers/shouldHideV2EraV1OriginalFromFeeds";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import {
  PageSize,
  type PostBookmarksRequest,
  usePostBookmarksQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const BookmarksFeed = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const viewerKey = currentAccount?.address ?? "anon";
  const virtuaCacheKey = useMemo(
    () => `window-feed:bookmarks-${viewerKey}`,
    [viewerKey]
  );
  const request: PostBookmarksRequest = {
    pageSize: PageSize.Ten
  };

  const { data, error, fetchMore, loading } = usePostBookmarksQuery({
    fetchPolicy: "cache-and-network",
    nextFetchPolicy: "cache-first",
    variables: { request }
  });

  const posts = data?.postBookmarks?.items ?? [];
  const heyOnlyPosts = useMemo(
    () =>
      posts.filter(
        (post) =>
          isAnyPostPublicationFromHeyApp(post) &&
          !shouldHideV2EraV1OriginalFromFeeds(post)
      ),
    [posts]
  );
  const pageInfo = data?.postBookmarks?.pageInfo;
  const hasMore = pageInfo?.next;

  const handleEndReached = useCallback(async () => {
    if (!hasMore || !pageInfo?.next) {
      return;
    }

    await fetchMore({
      variables: { request: { ...request, cursor: pageInfo.next } }
    });
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  useMainColumnScrollLock(true, loading, {
    hasContent: heyOnlyPosts.length > 0
  });

  return (
    <PostFeed
      embeddedInProfileShell
      emptyIcon={<BookmarkIcon className="size-icon-3xl" />}
      emptyMessage={t("bookmarks.empty")}
      error={error}
      errorTitle={t("bookmarks.failedToLoad")}
      flushListTop
      handleEndReached={handleEndReached}
      hasMore={hasMore}
      items={heyOnlyPosts}
      loading={loading}
      renderItem={(post) => <SinglePost key={post.id} post={post} />}
      virtuaCacheKey={virtuaCacheKey}
    />
  );
};

export default BookmarksFeed;
