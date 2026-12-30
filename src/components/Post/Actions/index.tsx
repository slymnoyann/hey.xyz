import type { ReactNode } from "react";
import { memo, useMemo } from "react";
import { PostExclusiveReactionProvider } from "@/context/PostExclusiveReactionContext";
import { FEED_POST_ACTIONS_SHELL_CLASS } from "@/data/constants";
import cn from "@/helpers/cn";
import { isRepost } from "@/helpers/postHelpers";
import { useLivePostActionState } from "@/hooks/useLivePostActionState";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import Comment from "./Comment";
import Like from "./Like";
import Bookmark from "./Menu/Bookmark";
import CopyPostLink from "./Menu/Share";
import {
  FEED_VIEWS_ITEM_CLASS,
  postActionsDetailItemClassName,
  postActionsDetailLayoutClassName,
  postActionsFeedChipItemClassName,
  postActionsFeedChipLayoutClassName,
  postActionsFeedChipLeadingGroupClassName,
  postActionsFeedChipTrailingGroupClassName,
  postActionsFeedChipTrailingItemClassName,
  postActionsItemClassName,
  postActionsReelsItemClassName,
  postActionsReelsLayoutClassName,
  postActionsReelsLeadingGroupClassName,
  postActionsReelsShellClassName,
  postActionsReelsTrailingGroupClassName,
  postActionsReelsTrailingItemClassName
} from "./postActionStyles";
import ShareMenu from "./Share";
import Views from "./Views";

interface PostActionsProps {
  className?: string;
  layout?: "detail" | "feed" | "reels";
  onCommentClick?: (post: PostFragment) => void;
  post: AnyPostFragment;
  shareReactionProvider?: boolean;
  showCount?: boolean;
}

const PostActionItem = ({
  children,
  className = postActionsItemClassName
}: {
  children: ReactNode;
  className?: string;
}) => <span className={className}>{children}</span>;

const PostActions = ({
  className,
  layout = "feed",
  onCommentClick,
  post,
  shareReactionProvider = false,
  showCount = false
}: PostActionsProps) => {
  const rawTargetPost = isRepost(post) ? post.repostOf : post;
  const targetPost = useLivePostActionState(rawTargetPost);
  const livePost = useMemo<AnyPostFragment>(() => {
    if (!targetPost || targetPost === rawTargetPost) {
      return post;
    }

    if (isRepost(post)) {
      return {
        ...post,
        repostOf: targetPost
      };
    }

    return targetPost;
  }, [post, rawTargetPost, targetPost]);

  if (!targetPost) {
    return null;
  }

  const isDetailLayout = layout === "detail";
  const isReelsLayout = layout === "reels";
  const hideInlineCount = isDetailLayout || showCount;
  const chipChrome = isReelsLayout ? "reels" : "feed";
  const countedItemClassName = isReelsLayout
    ? postActionsReelsItemClassName
    : isDetailLayout
      ? postActionsDetailItemClassName
      : postActionsFeedChipItemClassName;

  const countedReactions = (
    <PostActionItem className={countedItemClassName}>
      <Like chrome={chipChrome} post={targetPost} showCount={hideInlineCount} />
    </PostActionItem>
  );

  const countedActions = (
    <>
      <PostActionItem className={countedItemClassName}>
        <Comment
          chrome={chipChrome}
          onCommentClick={onCommentClick}
          post={targetPost}
          showCount={hideInlineCount}
        />
      </PostActionItem>
      <PostActionItem className={countedItemClassName}>
        <ShareMenu
          chrome={chipChrome}
          post={livePost}
          showCount={hideInlineCount}
        />
      </PostActionItem>
      {shareReactionProvider ? (
        countedReactions
      ) : (
        <PostExclusiveReactionProvider post={targetPost}>
          {countedReactions}
        </PostExclusiveReactionProvider>
      )}
      {isDetailLayout ? null : (
        <PostActionItem
          className={cn(countedItemClassName, FEED_VIEWS_ITEM_CLASS)}
        >
          <Views
            chrome={chipChrome}
            post={targetPost}
            showCount={hideInlineCount}
          />
        </PostActionItem>
      )}
    </>
  );

  const trailingItemClassName = isReelsLayout
    ? postActionsReelsTrailingItemClassName
    : postActionsFeedChipTrailingItemClassName;
  const trailingGroupClassName = isReelsLayout
    ? postActionsReelsTrailingGroupClassName
    : isDetailLayout
      ? "flex items-center justify-center gap-2"
      : postActionsFeedChipTrailingGroupClassName;
  const uncountedActions = (
    <span className={trailingGroupClassName}>
      <PostActionItem className={trailingItemClassName}>
        <Bookmark
          chrome={chipChrome}
          iconOnly
          post={targetPost}
          showCount={hideInlineCount}
        />
      </PostActionItem>
      <PostActionItem className={trailingItemClassName}>
        <CopyPostLink
          chrome={chipChrome}
          post={targetPost}
          showCount={hideInlineCount}
        />
      </PostActionItem>
    </span>
  );

  if (isReelsLayout) {
    return (
      <span className={cn(postActionsReelsShellClassName, className)}>
        <span className={postActionsReelsLayoutClassName}>
          <span className={postActionsReelsLeadingGroupClassName}>
            {countedActions}
          </span>
          {uncountedActions}
        </span>
      </span>
    );
  }

  return (
    <span className={cn(FEED_POST_ACTIONS_SHELL_CLASS, className)}>
      <span
        className={
          isDetailLayout
            ? postActionsDetailLayoutClassName
            : postActionsFeedChipLayoutClassName
        }
      >
        {isDetailLayout ? (
          countedActions
        ) : (
          <span className={postActionsFeedChipLeadingGroupClassName}>
            {countedActions}
          </span>
        )}
        {uncountedActions}
      </span>
    </span>
  );
};

export default memo(PostActions);
