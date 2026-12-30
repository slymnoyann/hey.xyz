import {
  ArrowUpOnSquareIcon,
  BookmarkIcon,
  ChatBubbleLeftIcon
} from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import PostActionControl from "@/components/Post/Actions/PostActionControl";
import { LikeIcon } from "@/components/Shared/Icons/LikeIcon";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import { ViewsIcon } from "@/components/Shared/Icons/ViewsIcon";
import { FEED_POST_ACTIONS_SHELL_CLASS } from "@/data/constants";
import cn from "@/helpers/cn";
import { isRepost } from "@/helpers/postHelpers";
import { useLivePostActionState } from "@/hooks/useLivePostActionState";
import { usePostReactionStats } from "@/hooks/usePostReactionStats";
import { usePostShareStats } from "@/hooks/usePostShareStats";
import { usePostViewChipState } from "@/hooks/usePostViewCount";
import type { AnyPostFragment } from "@/indexer/generated";
import {
  FEED_VIEWS_ITEM_CLASS,
  getPostActionChipCircleClassName,
  getPostActionChipGlyphFrameClassName,
  getPostActionChipPillClassName,
  postActionButtonSlotClassName,
  postActionDetailIconClassName,
  postActionIconClassName,
  postActionsDetailItemClassName,
  postActionsDetailLayoutClassName,
  postActionsFeedChipItemClassName,
  postActionsFeedChipLayoutClassName,
  postActionsFeedChipLeadingGroupClassName,
  postActionsFeedChipTrailingGroupClassName,
  postActionsFeedChipTrailingItemClassName
} from "./postActionStyles";

const ShellIcon = ({
  children,
  chrome = "default",
  count = 0,
  showInlineCount = true,
  variant = "cluster"
}: {
  children: ReactNode;
  chrome?: "default" | "feed";
  count?: number;
  showInlineCount?: boolean;
  variant?: "cluster" | "icon";
}) => (
  <PostActionControl
    chrome={chrome}
    className="text-text-secondary"
    count={count}
    showInlineCount={showInlineCount}
  >
    {(countNode) =>
      variant === "cluster" ? (
        <span className={getPostActionChipPillClassName(chrome)}>
          <span
            className={getPostActionChipGlyphFrameClassName(chrome, "quiet")}
          >
            {children}
          </span>
          {countNode}
        </span>
      ) : chrome === "feed" ? (
        <span className={getPostActionChipCircleClassName(chrome)}>
          {children}
        </span>
      ) : (
        <span className={postActionButtonSlotClassName}>{children}</span>
      )
    }
  </PostActionControl>
);

interface PostActionsIconShellProps {
  className?: string;
  layout?: "detail" | "feed";
  post: AnyPostFragment;
}

const PostActionsIconShell = ({
  className,
  layout = "feed",
  post
}: PostActionsIconShellProps) => {
  const targetPost = useLivePostActionState(
    isRepost(post) ? post.repostOf : post
  );
  const { comments, commentsPending, shares, sharesPending } =
    usePostShareStats(targetPost);
  const { upvotes, upvotesPending } = usePostReactionStats(targetPost);
  const { count: viewCount } = usePostViewChipState(targetPost?.id);
  const isDetailLayout = layout === "detail";
  const showInlineCount = !isDetailLayout;
  /**
   * The shell stands in for whichever row is still loading, so it has to match
   * that row's glyph: 18px in the feed, and the larger detail mark below the
   * detail layout, where the real actions render 24px (`size-icon-xl`) on desktop.
   */
  const shellIconClassName = isDetailLayout
    ? postActionDetailIconClassName
    : postActionIconClassName;

  const itemClassName = isDetailLayout
    ? postActionsDetailItemClassName
    : postActionsFeedChipItemClassName;

  return (
    <span aria-hidden className={cn(FEED_POST_ACTIONS_SHELL_CLASS, className)}>
      <span
        className={
          isDetailLayout
            ? postActionsDetailLayoutClassName
            : postActionsFeedChipLayoutClassName
        }
      >
        <span
          className={
            isDetailLayout
              ? "contents"
              : postActionsFeedChipLeadingGroupClassName
          }
        >
          <span className={itemClassName}>
            <ShellIcon
              chrome="feed"
              count={commentsPending ? 0 : comments}
              showInlineCount={showInlineCount}
            >
              <ChatBubbleLeftIcon className={shellIconClassName} />
            </ShellIcon>
          </span>
          <span className={itemClassName}>
            <ShellIcon
              chrome="feed"
              count={sharesPending ? 0 : shares}
              showInlineCount={showInlineCount}
            >
              <RepostIcon className={shellIconClassName} />
            </ShellIcon>
          </span>
          <span className={itemClassName}>
            <ShellIcon
              chrome="feed"
              count={upvotesPending ? 0 : upvotes}
              showInlineCount={showInlineCount}
            >
              <LikeIcon className={shellIconClassName} />
            </ShellIcon>
          </span>
          {isDetailLayout ? null : (
            <span className={cn(itemClassName, FEED_VIEWS_ITEM_CLASS)}>
              <ShellIcon
                chrome="feed"
                count={viewCount}
                showInlineCount={showInlineCount}
              >
                <ViewsIcon className={shellIconClassName} />
              </ShellIcon>
            </span>
          )}
        </span>
        <span
          className={
            isDetailLayout
              ? "flex items-center justify-center gap-2"
              : postActionsFeedChipTrailingGroupClassName
          }
        >
          <span className={postActionsFeedChipTrailingItemClassName}>
            <ShellIcon chrome="feed" showInlineCount={false} variant="icon">
              <BookmarkIcon className={shellIconClassName} />
            </ShellIcon>
          </span>
          <span className={postActionsFeedChipTrailingItemClassName}>
            <ShellIcon chrome="feed" showInlineCount={false} variant="icon">
              <ArrowUpOnSquareIcon className={shellIconClassName} />
            </ShellIcon>
          </span>
        </span>
      </span>
    </span>
  );
};

export default PostActionsIconShell;
