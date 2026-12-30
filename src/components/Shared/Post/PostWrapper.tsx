import { useApolloClient } from "@apollo/client";
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  ReactNode
} from "react";
import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router";
import { useStore } from "zustand";
import { useFeedVisiblePostIdsStore } from "@/components/Shared/Post/feedVisiblePostIdsContext";
import { useHomeKeepAliveVisibleWhen } from "@/context/HomeKeepAliveContext";
import { useProfileKeepAliveVisibleWhen } from "@/context/ProfileKeepAliveContext";
import cn from "@/helpers/cn";
import { INTERACTIVE_CURSOR_CLASS } from "@/helpers/designSystem";
import { observeFeedRowPrerender } from "@/helpers/feedRowPrerender";
import getAccount from "@/helpers/getAccount";
import {
  getPostViewTransitionId,
  preparePostFeedViewTransition,
  releasePostFeedViewTransition
} from "@/helpers/navigation/postFeedViewTransition";
import { dispatchOpenPostMenu } from "@/helpers/openPostMenuEvent";
import {
  observePostSeen,
  observePostViewportPrefetch
} from "@/helpers/postFeedObservers";
import { postUsesTallFeedCardPlaceholder } from "@/helpers/postHasFeedVisualMedia";
import {
  isRepost,
  resolveTargetPostFromAny,
  resolveTargetPostIdFromAny
} from "@/helpers/postHelpers";
import safeStartViewTransition from "@/helpers/safeStartViewTransition";
import {
  FEED_POST_ID_ATTR,
  FEED_PROFILE_LINK_SELECTOR
} from "@/helpers/scroll/feedScrollDom";
import { shouldIgnorePostNavigationClick } from "@/helpers/shouldIgnorePostNavigationClick";
import { enqueuePostView } from "@/helpers/supabase/enqueuePostView";
import {
  prefetchPostNavigationIntent,
  warmPostNavigationIntent
} from "@/helpers/warmNavigationIntent";
import useCaptureHomeFeedBeforeNavigate from "@/hooks/useCaptureHomeFeedBeforeNavigate";
import useDeferredHoverPrefetch from "@/hooks/useDeferredHoverPrefetch";
import { useLocale } from "@/hooks/useLocale";
import type { AnyPostFragment } from "@/indexer/generated";
import { postLinkStore } from "@/store/non-persisted/navigation/usePostLinkStore";
import { isMainScrollIdle } from "@/store/non-persisted/scroll/useMainScrollIdleStore";

interface PostWrapperProps {
  children: ReactNode | ReactNode[];
  className?: string;
  post: AnyPostFragment;
  shareViewTransition?: boolean;
}

const hasNavigationModifier = (event: {
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}): boolean =>
  Boolean(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

const SEEN_MIN_DWELL_MS = 250;

const PostWrapper = ({
  children,
  className = "",
  post,
  shareViewTransition = false
}: PostWrapperProps) => {
  const { t } = useLocale();
  const navigate = useNavigate();
  const captureHomeFeedBeforeNavigate = useCaptureHomeFeedBeforeNavigate();
  const articleRef = useRef<HTMLElement>(null);
  const visiblePostIdsStore = useFeedVisiblePostIdsStore();
  const longPressTimerRef = useRef<number | null>(null);
  const didLongPressRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  // A boolean per row: a tap re-renders the tapped row, not the whole feed.
  const isViewTransitionSource = useStore(
    postLinkStore,
    (state) =>
      shareViewTransition &&
      state.viewTransitionFeedRowId === post.id &&
      state.viewTransitionPostId === getPostViewTransitionId(post)
  );
  const apolloClient = useApolloClient();
  // Only subscribe to keep-alive visibility while this row owns a view
  // transition, so opening a post or pressing back never re-renders all rows.
  const isHomeVisible = useHomeKeepAliveVisibleWhen(isViewTransitionSource);
  const isProfileVisible = useProfileKeepAliveVisibleWhen(
    isViewTransitionSource
  );
  const targetPostId = resolveTargetPostIdFromAny(post);
  const targetAuthorAddress = resolveTargetPostFromAny(post)?.author?.address;

  const navigateToPost = useCallback((): void => {
    warmPostNavigationIntent(apolloClient, post);
    const transitionPostId = getPostViewTransitionId(post);
    preparePostFeedViewTransition({
      feedRowId: post.id,
      nameId: transitionPostId
    });
    captureHomeFeedBeforeNavigate(`/posts/${post.slug}`);
    safeStartViewTransition(() => {
      navigate(`/posts/${post.slug}`);
    });
    releasePostFeedViewTransition(transitionPostId);
  }, [apolloClient, captureHomeFeedBeforeNavigate, navigate, post]);

  const handlePrefetchPost = useCallback(() => {
    prefetchPostNavigationIntent(apolloClient, post);
  }, [apolloClient, post]);

  const {
    handlePointerDown: handleHoverPrefetchPointerDown,
    handlePointerEnter: handleHoverPrefetchPointerEnter,
    handlePointerLeave
  } = useDeferredHoverPrefetch(handlePrefetchPost);

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current == null) {
      return;
    }

    window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = null;
  }, []);

  const handlePointerEnter = useCallback(() => {
    if (!isMainScrollIdle()) {
      return;
    }

    handleHoverPrefetchPointerEnter();
  }, [handleHoverPrefetchPointerEnter]);

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || hasNavigationModifier(event)) {
        return;
      }

      handleHoverPrefetchPointerDown(event);

      const target = event.target;

      if (
        target instanceof Element &&
        typeof target.closest === "function" &&
        target.closest(FEED_PROFILE_LINK_SELECTOR)
      ) {
        return;
      }

      if (
        event.pointerType !== "touch" ||
        shouldIgnorePostNavigationClick(event.target)
      ) {
        return;
      }

      didLongPressRef.current = false;
      pointerStartRef.current = { x: event.clientX, y: event.clientY };
      clearLongPressTimer();
      longPressTimerRef.current = window.setTimeout(() => {
        didLongPressRef.current = true;
      }, 420);
    },
    [clearLongPressTimer, handleHoverPrefetchPointerDown]
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const start = pointerStartRef.current;
      if (!start || longPressTimerRef.current == null) {
        return;
      }

      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (dx * dx + dy * dy < 144) {
        return;
      }

      clearLongPressTimer();
      didLongPressRef.current = false;
    },
    [clearLongPressTimer]
  );

  const handlePointerEnd = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      clearLongPressTimer();
      pointerStartRef.current = null;

      if (
        !didLongPressRef.current ||
        shouldIgnorePostNavigationClick(event.target)
      ) {
        return;
      }

      const postId = post.id;
      window.setTimeout(() => {
        dispatchOpenPostMenu(postId);
        didLongPressRef.current = false;
      }, 40);
    },
    [clearLongPressTimer, post.id]
  );

  const handleArticlePointerLeave = useCallback(() => {
    clearLongPressTimer();
    pointerStartRef.current = null;
    handlePointerLeave();
  }, [clearLongPressTimer, handlePointerLeave]);

  const handleClick = (event: MouseEvent<HTMLElement>): void => {
    if (didLongPressRef.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const selection = window.getSelection();

    if (selection?.toString().length) {
      return;
    }

    if (shouldIgnorePostNavigationClick(event.target)) {
      return;
    }

    event.stopPropagation();

    if (hasNavigationModifier(event) || event.button !== 0) {
      return;
    }

    navigateToPost();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    if (event.key === " ") {
      event.preventDefault();
    }

    const selection = window.getSelection();

    if (selection?.toString().length) {
      return;
    }

    if (shouldIgnorePostNavigationClick(event.target)) {
      return;
    }

    event.stopPropagation();
    navigateToPost();
  };

  useEffect(() => {
    const el = articleRef.current;

    if (!el || !visiblePostIdsStore) {
      return;
    }

    return visiblePostIdsStore.observePost(el, post.id);
  }, [post.id, visiblePostIdsStore]);

  // Rendered ahead of the viewport so a fast scroll never meets a row still
  // at its placeholder height (see feedRowPrerender).
  useEffect(() => {
    const el = articleRef.current;

    return el ? observeFeedRowPrerender(el) : undefined;
  }, []);

  useEffect(() => {
    const el = articleRef.current;

    if (!el) {
      return;
    }

    let timeoutId = 0;

    const unobservePrefetch = observePostViewportPrefetch(
      el,
      post.id,
      handlePrefetchPost
    );
    const unobserveSeen = observePostSeen(el, {
      onSeen: () => {
        window.clearTimeout(timeoutId);
        timeoutId = window.setTimeout(() => {
          if (targetPostId) {
            enqueuePostView(targetPostId, targetAuthorAddress);
          }
        }, SEEN_MIN_DWELL_MS);
      },
      onUnseen: () => {
        window.clearTimeout(timeoutId);
      }
    });

    return () => {
      window.clearTimeout(timeoutId);
      unobservePrefetch();
      unobserveSeen();
    };
  }, [handlePrefetchPost, post.id, targetAuthorAddress, targetPostId]);

  const viewTransitionPostId = useMemo(
    () => getPostViewTransitionId(post),
    [post]
  );

  const postPerformanceClass = useMemo(
    () =>
      postUsesTallFeedCardPlaceholder(post)
        ? "feed-post-card-visual"
        : "feed-post-card-performance",
    [post]
  );

  const openPostAriaLabel = useMemo(() => {
    const targetPost = isRepost(post) ? post.repostOf : post;
    const authorName = getAccount(targetPost?.author).name;

    if (!authorName || authorName === "...") {
      return t("post.openPost");
    }

    return `${authorName}. ${t("post.openPost")}`;
  }, [post, t]);

  const usesTallPlaceholder = postUsesTallFeedCardPlaceholder(post);

  const articleStyle = useMemo<CSSProperties>(() => {
    // Phase 1 list virtualization substitute: skip offscreen layout work, keep
    // intrinsic size so scrollbars / Ctrl+F stay stable. Tall visual/embed rows
    // use the 600px placeholder; text rows use 240px (see postHasFeedVisualMedia).
    const style: CSSProperties = {
      containIntrinsicSize: usesTallPlaceholder ? "auto 600px" : "auto 240px",
      contentVisibility: "auto"
    };

    // Name matches FullPost (original id), but only the clicked feed row arms
    // so sibling reposts of the same original do not duplicate the VT name.
    if (!isViewTransitionSource) {
      return style;
    }

    // Keep-alive layers stay mounted under overlays; clear the shared name so
    // FullPost is the only `post-*` participant in the transition's new state.
    if (!isHomeVisible || !isProfileVisible) {
      return style;
    }

    return {
      ...style,
      viewTransitionName: `post-${viewTransitionPostId}`
    };
  }, [
    isHomeVisible,
    isProfileVisible,
    isViewTransitionSource,
    usesTallPlaceholder,
    viewTransitionPostId
  ]);

  return (
    <article
      aria-label={openPostAriaLabel}
      className={cn(
        INTERACTIVE_CURSOR_CLASS,
        "contain-layout contain-style",
        postPerformanceClass,
        className
      )}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onPointerCancel={handlePointerEnd}
      onPointerDown={handlePointerDown}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handleArticlePointerLeave}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      ref={articleRef}
      style={articleStyle}
      {...{ [FEED_POST_ID_ATTR]: post.id, tabIndex: 0 }}
    >
      {children}
    </article>
  );
};

export default memo(PostWrapper);
