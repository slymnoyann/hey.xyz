import {
  type ComponentType,
  lazy,
  memo,
  Suspense,
  startTransition,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from "react";
import { useLocation } from "react-router";
import PostDetailNavFallback from "@/components/Post/PostDetailNavFallback";
import { PostKeepAliveProvider } from "@/context/PostKeepAliveContext";
import cn from "@/helpers/cn";
import { afterNextFrame } from "@/helpers/navigation/afterNextFrame";
import { blurFocusedDescendant } from "@/helpers/navigation/blurFocusedDescendant";
import { resolveDetailOverlayPortContent } from "@/helpers/navigation/detailOverlayScrollPort";
import { isPostDetailOverlayPath } from "@/helpers/navigation/homeKeepAlivePaths";
import {
  clearPostKeepAliveOrigin,
  getPostKeepAliveOriginPathname,
  parsePostKeepAliveSlug,
  rememberPostKeepAliveOrigin,
  shouldActivatePostKeepAlive
} from "@/helpers/navigation/postKeepAlivePaths";
import { isProfileRoutePath } from "@/helpers/navigation/profileKeepAlivePaths";
import { preloadCommentFeedChunk } from "@/helpers/preloadCommentFeedChunk";
import {
  getPreloadedViewPost,
  preloadViewPostChunk,
  subscribeViewPostPreload
} from "@/helpers/preloadViewPostChunk";
import { readPostBootstrap } from "@/helpers/readPostBootstrap";
import useDeferredOverlayCover from "@/hooks/useDeferredOverlayCover";
import { useIsHydrating } from "@/hooks/useIsHydrating";
import useStickyPreloadedComponent from "@/hooks/useStickyPreloadedComponent";

const LazyViewPost = lazy(() => import("@/components/Post"));

export const PostRoutePlaceholder = (): null => null;

/**
 * Cold load of a post page with an SSR bootstrap: the sync fallback paints the
 * post (author, text, main image) from the bootstrap, and that paint is the
 * page's LCP. Requesting the full post chunk graph (~110 files) in the same
 * frame put all of it ahead of that paint on a slow connection. The fallback
 * now paints first and the post chunk starts two frames later; the fallback
 * stays on screen (transition) until the real post is ready, so what the
 * reader sees is unchanged. Only the first post view of a page load waits.
 */
let hasHandledColdPostPaint = false;

const shouldWaitForColdPostPaint = (slug: string | null | undefined): boolean =>
  !hasHandledColdPostPaint &&
  !getPreloadedViewPost() &&
  Boolean(slug) &&
  Boolean(readPostBootstrap({ slug: slug ?? undefined }));

interface PersistentPostLayerProps {
  /** When true, render even if Layout hosts the post in the overlay scrollport. */
  forceOverlayPort?: boolean;
}

const PersistentPostLayer = ({
  forceOverlayPort = false
}: PersistentPostLayerProps = {}) => {
  const { pathname } = useLocation();
  const layerRef = useRef<HTMLDivElement>(null);
  const isPostRoute = isPostDetailOverlayPath(pathname);
  const [hideFromA11y, setHideFromA11y] = useState(!isPostRoute);
  // Derived, so coming back clears it in the same commit as the cover.
  const isHiddenFromA11y = hideFromA11y && !isPostRoute;
  const shouldKeepAlive = shouldActivatePostKeepAlive(pathname);
  const overlayPort = resolveDetailOverlayPortContent(pathname);
  const shouldCoverKeepAlive = !isPostRoute && overlayPort === "profile";
  const isVisuallyCovered = useDeferredOverlayCover(shouldCoverKeepAlive);
  const isCollapsedKeepAlive = !isPostRoute && overlayPort !== "profile";
  const PreloadedViewPost = useSyncExternalStore(
    subscribeViewPostPreload,
    getPreloadedViewPost,
    () => null
  );

  const skipForOverlayPort =
    (overlayPort === "post" ||
      (overlayPort === "profile" && shouldKeepAlive)) &&
    !forceOverlayPort;

  const postPathname = isPostRoute
    ? pathname
    : getPostKeepAliveOriginPathname();
  const keepAliveSlug = parsePostKeepAliveSlug(postPathname);
  const shouldRenderLayer =
    !skipForOverlayPort && shouldKeepAlive && Boolean(keepAliveSlug);
  // Server markup already shows the post; the server never waits either.
  const isHydrating = useIsHydrating();
  const [isWaitingForColdPaint, setIsWaitingForColdPaint] = useState(
    () =>
      !isHydrating &&
      isPostRoute &&
      shouldRenderLayer &&
      shouldWaitForColdPostPaint(keepAliveSlug)
  );

  useEffect(() => {
    if (!isWaitingForColdPaint) {
      return;
    }

    hasHandledColdPostPaint = true;
    let secondFrame = 0;
    const release = () => {
      startTransition(() => {
        setIsWaitingForColdPaint(false);
      });
    };
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(release);
    });
    // Background tabs get no frames.
    const timeout = window.setTimeout(release, 500);

    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      window.clearTimeout(timeout);
    };
  }, [isWaitingForColdPaint]);

  const ViewPost = useStickyPreloadedComponent(
    PreloadedViewPost,
    LazyViewPost,
    shouldRenderLayer
  ) as ComponentType<{ keepAliveSlug?: string }>;

  useEffect(() => {
    if (isPostRoute) {
      rememberPostKeepAliveOrigin(pathname);
      return;
    }

    if (isProfileRoutePath(pathname) && shouldKeepAlive) {
      return;
    }

    clearPostKeepAliveOrigin();
  }, [isPostRoute, pathname, shouldKeepAlive]);

  useLayoutEffect(() => {
    if (isPostRoute) {
      setHideFromA11y(false);
      return;
    }

    // With the cover's own frame: blurring and `inert` each restyle the whole
    // layer, and inside the navigation commit that came on top of the cover's.
    return afterNextFrame(() => {
      blurFocusedDescendant(layerRef.current);
      setHideFromA11y(true);
    });
  }, [isPostRoute]);

  if (shouldRenderLayer && isPostRoute && !isWaitingForColdPaint) {
    preloadViewPostChunk({ force: true });
    preloadCommentFeedChunk();
  }

  useEffect(() => {
    if (!shouldRenderLayer || !isPostRoute || isWaitingForColdPaint) {
      return;
    }

    preloadViewPostChunk({ force: true });
  }, [isPostRoute, isWaitingForColdPaint, shouldRenderLayer]);

  // One element per input. While the server markup of this boundary is still
  // dehydrated (the post chunk has not arrived), a re-render that hands it new
  // children makes React drop the server HTML and render the boundary on the
  // client. The preload store re-renders this layer exactly then; with the
  // same element React skips the boundary and hydrates it when the chunk
  // lands.
  const content = useMemo(() => {
    const postNode = <ViewPost keepAliveSlug={keepAliveSlug} />;

    return ViewPost !== LazyViewPost ? (
      postNode
    ) : (
      <Suspense fallback={isPostRoute ? <PostDetailNavFallback /> : null}>
        {isWaitingForColdPaint ? <PostDetailNavFallback /> : postNode}
      </Suspense>
    );
  }, [ViewPost, isPostRoute, isWaitingForColdPaint, keepAliveSlug]);

  if (!shouldRenderLayer) {
    return null;
  }

  return (
    <PostKeepAliveProvider isPostVisible={isPostRoute}>
      <div
        aria-hidden={isHiddenFromA11y || undefined}
        className={cn(
          "[contain:layout_style]",
          shouldCoverKeepAlive && "pointer-events-none",
          isVisuallyCovered && "invisible opacity-0"
        )}
        hidden={isCollapsedKeepAlive || shouldCoverKeepAlive}
        inert={isHiddenFromA11y || undefined}
        ref={layerRef}
      >
        {content}
      </div>
    </PostKeepAliveProvider>
  );
};

export default memo(PersistentPostLayer);
