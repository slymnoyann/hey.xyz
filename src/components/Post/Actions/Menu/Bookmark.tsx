import {
  type ApolloCache,
  type NormalizedCacheObject,
  useApolloClient
} from "@apollo/client";
import { BookmarkIcon as BookmarkIconOutline } from "@heroicons/react/24/outline";
import { BookmarkIcon as BookmarkIconSolid } from "@heroicons/react/24/solid";
import {
  type MouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import PostActionControl from "@/components/Post/Actions/PostActionControl";
import {
  getPostActionChipCircleClassName,
  getPostActionChipControlRowClassName,
  getPostActionChipGlyphFrameClassName,
  getPostActionChipPillClassName,
  getPostActionChromeToneClassName,
  type PostActionChrome,
  postActionActiveCountClassName,
  resolvePostActionIconClassName
} from "@/components/Post/Actions/postActionStyles";
import IconSwap from "@/components/Shared/Transitions/IconSwap";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { buildPostAuthIntent } from "@/helpers/buildGuestAuthIntent";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import { hapticImpact } from "@/helpers/haptics";
import { holdPostAction, releasePostAction } from "@/helpers/heldPostActions";
import { withToast } from "@/helpers/lazyToast";
import { openLoginModal } from "@/helpers/openLoginModal";
import {
  adjustPostStatCount,
  reconcileBookmarkCountWithStatus
} from "@/helpers/sanitizePostStatCount";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLivePostActionState } from "@/hooks/useLivePostActionState";
import { useLocale } from "@/hooks/useLocale";
import {
  type PostFragment,
  useBookmarkPostMutation,
  useUndoBookmarkPostMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface BookmarkProps {
  chrome?: PostActionChrome;
  iconOnly?: boolean;
  post: PostFragment;
  showCount?: boolean;
}

const Bookmark = ({
  chrome = "default",
  iconOnly = false,
  post,
  showCount = false
}: BookmarkProps) => {
  const { t } = useLocale();
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const livePost = useLivePostActionState(post);
  const serverHasBookmarked = livePost.operations?.hasBookmarked ?? false;
  const [hasBookmarked, setHasBookmarked] = useState(() => serverHasBookmarked);

  useEffect(() => {
    setHasBookmarked(serverHasBookmarked);
  }, [livePost.id, serverHasBookmarked]);

  const iconClassName = resolvePostActionIconClassName(chrome, showCount);

  const writeBookmarkCache = useCallback(
    (
      cache: ApolloCache<NormalizedCacheObject>,
      nextBookmarked: boolean,
      count: number
    ) => {
      const operations = livePost.operations;
      if (operations) {
        const operationsId = cache.identify(operations);
        if (operationsId) {
          cache.modify({
            fields: { hasBookmarked: () => nextBookmarked },
            id: operationsId
          });
        }
      }

      const postCacheId =
        cache.identify(livePost) ??
        cache.identify({ __typename: "Post", id: livePost.id });

      if (postCacheId) {
        cache.modify({
          fields: {
            stats: (existingData) => ({
              ...existingData,
              bookmarks: count
            })
          },
          id: postCacheId
        });
      }
    },
    [livePost]
  );

  const bookmarkCount = reconcileBookmarkCountWithStatus(
    livePost.stats?.bookmarks,
    hasBookmarked
  );

  const previousCountRef = useRef(bookmarkCount);

  const applyBookmark = (nextBookmarked: boolean) => {
    const nextCount = adjustPostStatCount(
      bookmarkCount,
      nextBookmarked ? 1 : -1
    );

    previousCountRef.current = bookmarkCount;
    setHasBookmarked(nextBookmarked);
    holdPostAction(livePost.id, "bookmarks", nextBookmarked, nextCount);
    writeBookmarkCache(
      apolloClient.cache as ApolloCache<NormalizedCacheObject>,
      nextBookmarked,
      nextCount
    );
  };

  const revertBookmark = (previousBookmarked: boolean) => {
    releasePostAction(livePost.id, "bookmarks");
    setHasBookmarked(previousBookmarked);
    writeBookmarkCache(
      apolloClient.cache as ApolloCache<NormalizedCacheObject>,
      previousBookmarked,
      previousCountRef.current
    );
  };

  const [bookmarkPost] = useBookmarkPostMutation({
    onCompleted: () => {
      withToast((toast) => toast.success(t("post.menu.bookmarkSuccess")));
    },
    onError: (error: unknown) => {
      revertBookmark(false);
      errorToast(error);
    },
    variables: { request: { post: livePost.id } }
  });

  const [undoBookmarkPost] = useUndoBookmarkPostMutation({
    onCompleted: () => {
      if (
        typeof window !== "undefined" &&
        window.location.pathname === "/bookmarks"
      ) {
        const postCacheId =
          apolloClient.cache.identify(livePost) ??
          apolloClient.cache.identify({ __typename: "Post", id: livePost.id });
        if (postCacheId) {
          apolloClient.cache.evict({ id: postCacheId });
        }
      }
      withToast((toast) => toast.success(t("post.menu.unbookmarkSuccess")));
    },
    onError: (error: unknown) => {
      revertBookmark(true);
      errorToast(error);
    },
    variables: { request: { post: livePost.id } }
  });

  const handleToggleBookmark = async () => {
    if (hasBookmarked) {
      applyBookmark(false);
      umami.track("unbookmark_post");
      return await undoBookmarkPost();
    }

    applyBookmark(true);
    umami.track("bookmark_post");
    return await bookmarkPost();
  };

  const handleInlineClick = async (event: MouseEvent<HTMLButtonElement>) => {
    stopEventPropagation(event);
    if (!currentAccount) {
      openLoginModal(buildPostAuthIntent(post, "bookmark"));
      return;
    }
    hapticImpact();
    await handleToggleBookmark();
  };

  const bookmarkLabel = hasBookmarked
    ? t("post.menu.removeBookmark")
    : t("post.menu.bookmark");
  const bookmarkGlyph = (
    <IconSwap
      a={<BookmarkIconOutline aria-hidden className={iconClassName} />}
      b={<BookmarkIconSolid aria-hidden className={iconClassName} />}
      isB={hasBookmarked}
      motion="drop"
    />
  );

  if (iconOnly) {
    return (
      <div
        className={cn(
          getPostActionChromeToneClassName(chrome, "bookmark", hasBookmarked),
          getPostActionChipControlRowClassName(chrome)
        )}
      >
        <Tooltip content={bookmarkLabel} placement="top" withDelay>
          <button
            aria-label={bookmarkLabel}
            aria-pressed={hasBookmarked}
            className={getPostActionChipCircleClassName(chrome, "bookmark")}
            onClick={handleInlineClick}
            type="button"
          >
            {bookmarkGlyph}
          </button>
        </Tooltip>
      </div>
    );
  }

  return (
    <PostActionControl
      chrome={chrome}
      className={getPostActionChromeToneClassName(
        chrome,
        "bookmark",
        hasBookmarked
      )}
      count={bookmarkCount}
      countClassName={
        hasBookmarked ? postActionActiveCountClassName : undefined
      }
      showInlineCount={!showCount}
    >
      {(countNode) => (
        <Tooltip content={bookmarkLabel} placement="top" withDelay>
          <button
            aria-label={bookmarkLabel}
            aria-pressed={hasBookmarked}
            className={getPostActionChipPillClassName(chrome)}
            onClick={handleInlineClick}
            type="button"
          >
            <span
              className={getPostActionChipGlyphFrameClassName(
                chrome,
                "bookmark"
              )}
            >
              {bookmarkGlyph}
            </span>
            {countNode}
          </button>
        </Tooltip>
      )}
    </PostActionControl>
  );
};

export default Bookmark;
