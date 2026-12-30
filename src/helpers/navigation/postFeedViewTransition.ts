import { flushSync } from "react-dom";
import { waitForTransitionFinished } from "@/helpers/navigation/navigationLifecycle";
import { shouldUseViewTransition } from "@/helpers/navigation/sharedElementMorph";
import { isRepost } from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";
import { postLinkStore } from "@/store/non-persisted/navigation/usePostLinkStore";

/** Original post id — shared with FullPost for the morph name. */
export const getPostViewTransitionId = (post: AnyPostFragment): string => {
  const targetPost = isRepost(post) ? post.repostOf : post;

  return targetPost?.id ?? post.id;
};

export const postViewTransitionName = (postId: string): string =>
  `post-${postId}`;

interface PreparePostFeedViewTransitionOptions {
  /** Unique feed row id (repost wrapper id or post id) — only this card arms. */
  feedRowId: string;
  /** Original post id used in `view-transition-name: post-{id}`. */
  nameId: string;
}

/** Mark the single feed card that should morph; must run before startViewTransition. */
export const preparePostFeedViewTransition = ({
  feedRowId,
  nameId
}: PreparePostFeedViewTransitionOptions): void => {
  if (!shouldUseViewTransition()) {
    return;
  }

  flushSync(() => {
    postLinkStore.setState({
      viewTransitionFeedRowId: feedRowId,
      viewTransitionPostId: nameId
    });
  });
};

/** Drop the feed-side name after the transition captures old/new states. */
export const releasePostFeedViewTransition = (nameId: string): void => {
  if (postLinkStore.getState().viewTransitionPostId !== nameId) {
    return;
  }

  void waitForTransitionFinished().finally(() => {
    if (postLinkStore.getState().viewTransitionPostId === nameId) {
      postLinkStore.setState({
        viewTransitionFeedRowId: null,
        viewTransitionPostId: null
      });
    }
  });
};
