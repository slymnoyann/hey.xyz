import { useApolloClient } from "@apollo/client";
import type { ComponentProps, PointerEvent, ReactNode } from "react";
import { memo, useCallback } from "react";
import { Link, useNavigate } from "react-router";
import cn from "@/helpers/cn";
import {
  getPostViewTransitionId,
  preparePostFeedViewTransition,
  releasePostFeedViewTransition
} from "@/helpers/navigation/postFeedViewTransition";
import safeStartViewTransition from "@/helpers/safeStartViewTransition";
import {
  prefetchPostNavigationIntent,
  warmPostNavigationIntent
} from "@/helpers/warmNavigationIntent";
import useCaptureHomeFeedBeforeNavigate from "@/hooks/useCaptureHomeFeedBeforeNavigate";
import useDeferredHoverPrefetch from "@/hooks/useDeferredHoverPrefetch";
import type { AnyPostFragment } from "@/indexer/generated";

interface PostLinkProps extends Omit<ComponentProps<typeof Link>, "to"> {
  post: AnyPostFragment;
  children: ReactNode;
}

const hasNavigationModifier = (event: {
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}): boolean =>
  Boolean(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

const PostLink = ({
  post,
  children,
  className,
  onClick,
  onPointerDown,
  ...props
}: PostLinkProps) => {
  const navigate = useNavigate();
  const captureHomeFeedBeforeNavigate = useCaptureHomeFeedBeforeNavigate();
  const apolloClient = useApolloClient();

  const prefetchPost = useCallback(() => {
    prefetchPostNavigationIntent(apolloClient, post);
  }, [apolloClient, post]);

  const {
    handlePointerDown: handleHoverPrefetchPointerDown,
    handlePointerEnter,
    handlePointerLeave
  } = useDeferredHoverPrefetch(prefetchPost);

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLAnchorElement>) => {
      onPointerDown?.(event);

      if (event.button === 0 && !hasNavigationModifier(event)) {
        handleHoverPrefetchPointerDown(event);
      }
    },
    [handleHoverPrefetchPointerDown, onPointerDown]
  );

  return (
    <Link
      className={cn(
        "underline-offset-2 outline-hidden hover:underline focus-visible:underline",
        className
      )}
      to={`/posts/${post.slug}`}
      {...props}
      onClick={(event) => {
        event.stopPropagation();
        warmPostNavigationIntent(apolloClient, post);

        if (hasNavigationModifier(event) || event.button !== 0) {
          onClick?.(event);
          return;
        }

        event.preventDefault();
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
        onClick?.(event);
      }}
      onPointerDown={handlePointerDown}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </Link>
  );
};

export default memo(PostLink);
