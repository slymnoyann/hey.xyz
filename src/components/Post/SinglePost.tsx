import type { ReactNode } from "react";
import { lazy, memo, Suspense, useMemo } from "react";
import ActionType from "@/components/Home/Timeline/EventType";
import PostActionsIconShell from "@/components/Post/Actions/PostActionsIconShell";
import DuplicateContentBanner from "@/components/Post/DuplicateContentBanner";
import ContentWarningGate from "@/components/Shared/Post/ContentWarningGate";
import { FeedTranslateScopeProvider } from "@/components/Shared/Post/feedTranslateScopeContext";
import PostWrapper from "@/components/Shared/Post/PostWrapper";
import { useGroupPageAddress } from "@/context/GroupPageAddressContext";
import { PostTranslateSlotProvider } from "@/context/PostTranslateSlotContext";
import {
  FEED_POST_CONTEXT_ROW_TOP_CLASS,
  FEED_POST_FRAME_PADDING_CLASS,
  FEED_POST_INNER_CONTENT_FRAME_CLASS
} from "@/data/constants";
import cn from "@/helpers/cn";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import { optionalImport } from "@/helpers/lazyWithRetry";
import { registerOpenedPostPreview } from "@/helpers/navigation/openedPostPreview";
import { getPostFeedGroup } from "@/helpers/postHelpers";
import useIsHighlightedNewHomePost from "@/hooks/useIsHighlightedNewHomePost";
import type {
  AnyPostFragment,
  TimelineItemFragment
} from "@/indexer/generated";
import FeedPostBody from "./FeedPostBody";
import HiddenPost from "./HiddenPost";
import OpenedPostPreview from "./OpenedPostPreview";
import PostAvatar from "./PostAvatar";
import PostHeader from "./PostHeader";
import PostType, { isReplyPost } from "./Type";
import PostContextRow from "./Type/PostContextRow";
import Reposted from "./Type/Reposted";

const PostActions = lazy(() =>
  firstScreenModule("PostActions", () =>
    optionalImport(() => import("./Actions"))
  )
);

registerOpenedPostPreview(OpenedPostPreview);

interface SinglePostProps {
  timelineItem?: TimelineItemFragment;
  post: AnyPostFragment;
  duplicateContentPosts?: AnyPostFragment[];
  className?: string;
  showType?: boolean;
  leadingSlot?: ReactNode;
  showThreadConnector?: boolean;
}

const SinglePost = ({
  timelineItem,
  post,
  duplicateContentPosts,
  className,
  showType = true,
  leadingSlot = null,
  showThreadConnector = false
}: SinglePostProps) => {
  const activeGroupPageAddress = useGroupPageAddress();
  const rootPost =
    duplicateContentPosts?.[0] ?? (timelineItem ? timelineItem.primary : post);
  const isHighlightedNewPost = useIsHighlightedNewHomePost(rootPost.id);
  const postedInGroup = getPostFeedGroup(rootPost);
  const showPostedInGroup = Boolean(
    postedInGroup &&
      (!activeGroupPageAddress ||
        activeGroupPageAddress.toLowerCase() !==
          String(postedInGroup.address).toLowerCase())
  );
  const contextGroup = showPostedInGroup ? postedInGroup : null;
  const contextLeading = duplicateContentPosts ? null : timelineItem?.reposts
      ?.length ? (
    <ActionType timelineItem={timelineItem} />
  ) : showType && post.__typename === "Repost" ? (
    <Reposted account={post.author} />
  ) : null;

  const hasLeadingFeedHeader = useMemo(
    () =>
      Boolean(duplicateContentPosts?.length) ||
      Boolean(leadingSlot) ||
      Boolean(timelineItem) ||
      showPostedInGroup ||
      (showType &&
        (post.__typename === "Repost" ||
          (post.__typename === "Post" && post.commentOn))),
    [
      duplicateContentPosts,
      leadingSlot,
      post,
      showPostedInGroup,
      showType,
      timelineItem
    ]
  );

  const showsThread = showType && !duplicateContentPosts && isReplyPost(post);
  const contextRow = {
    className: FEED_POST_CONTEXT_ROW_TOP_CLASS,
    group: contextGroup,
    leading: contextLeading,
    trailing: duplicateContentPosts ? null : leadingSlot
  };

  return (
    <PostTranslateSlotProvider placement="header">
      <FeedTranslateScopeProvider feedPostId={rootPost.id}>
        <PostWrapper
          className={cn(
            FEED_POST_FRAME_PADDING_CLASS,
            "w-full min-w-0 border-border-subtle border-b transition-colors duration-150 ease-standard",
            "group/post hover:bg-surface-hover/55 focus-visible:bg-surface-hover/55",
            isHighlightedNewPost &&
              "border-l-2 border-l-brand-500 bg-brand-500/5 dark:bg-brand-500/10",
            className
          )}
          post={rootPost}
          shareViewTransition
        >
          {duplicateContentPosts ? (
            <DuplicateContentBanner posts={duplicateContentPosts} />
          ) : null}
          {showsThread ? null : (
            <PostContextRow {...contextRow} aloneClassName="-mb-1.5" />
          )}
          {showsThread ? (
            <>
              <PostType
                context={contextRow}
                post={post}
                showRepost={false}
                showType
              />
              <PostContextRow connector="feed" />
            </>
          ) : null}
          <div
            className={cn(
              "flex gap-x-3 overflow-visible",
              showThreadConnector ? "items-stretch" : "items-start",
              hasLeadingFeedHeader
                ? "mt-0.5 pt-0"
                : FEED_POST_INNER_CONTENT_FRAME_CLASS
            )}
          >
            <div className="relative w-9 shrink-0 self-stretch md:w-11">
              <PostAvatar post={rootPost} timelineItem={timelineItem} />
              {showThreadConnector ? (
                <div
                  aria-hidden
                  className="absolute top-10 -bottom-2 left-1/2 z-base w-[1.5px] -translate-x-1/2 rounded-full bg-border-strong md:top-12"
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1 overflow-visible md:w-[calc(100%-55px)]">
              <PostHeader post={rootPost} timelineItem={timelineItem} />
              {post.isDeleted ? (
                <HiddenPost type={post.__typename} />
              ) : (
                <ContentWarningGate post={rootPost}>
                  <FeedPostBody post={rootPost} />
                </ContentWarningGate>
              )}
              {post.isDeleted ? null : (
                <Suspense fallback={<PostActionsIconShell post={rootPost} />}>
                  <PostActions post={rootPost} />
                </Suspense>
              )}
            </div>
          </div>
        </PostWrapper>
      </FeedTranslateScopeProvider>
    </PostTranslateSlotProvider>
  );
};

export default memo(SinglePost);
