import { lazy, memo, Suspense } from "react";
import PostActionsIconShell from "@/components/Post/Actions/PostActionsIconShell";
import ContentWarningGate from "@/components/Shared/Post/ContentWarningGate";
import { FeedTranslateScopeProvider } from "@/components/Shared/Post/feedTranslateScopeContext";
import PostWrapper from "@/components/Shared/Post/PostWrapper";
import { PostTranslateSlotProvider } from "@/context/PostTranslateSlotContext";
import {
  FEED_POST_FRAME_PADDING_CLASS,
  FEED_POST_INNER_CONTENT_FRAME_CLASS
} from "@/data/constants";
import cn from "@/helpers/cn";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import { optionalImport } from "@/helpers/lazyWithRetry";
import useIsHighlightedNewHomePost from "@/hooks/useIsHighlightedNewHomePost";
import type { AnyPostFragment } from "@/indexer/generated";
import FeedPostBody from "./FeedPostBody";
import HiddenPost from "./HiddenPost";
import PostAvatar from "./PostAvatar";
import PostHeader from "./PostHeader";
import PostContextRow from "./Type/PostContextRow";

const PostActions = lazy(() =>
  firstScreenModule("PostActions", () =>
    optionalImport(() => import("./Actions"))
  )
);

interface ThreadFeedRowProps {
  className?: string;
  isFirstInThread?: boolean;
  paddingVariant?: "comment" | "none" | "thread";
  post: AnyPostFragment;
  showConnectorAbove?: boolean;
  showConnectorBelow?: boolean;
  showMore?: boolean;
}

const ThreadFeedRow = ({
  className = "",
  isFirstInThread = false,
  paddingVariant = "none",
  post,
  showConnectorAbove = false,
  showConnectorBelow = false,
  showMore = true
}: ThreadFeedRowProps) => {
  const isHighlightedNewPost = useIsHighlightedNewHomePost(post.id);

  const usesThreadPadding = paddingVariant === "thread";
  const usesCommentPadding = paddingVariant === "comment";
  const startsThread = usesCommentPadding || isFirstInThread;

  return (
    <PostTranslateSlotProvider placement="header">
      <FeedTranslateScopeProvider feedPostId={post.id}>
        <PostWrapper
          className={cn(
            "w-full min-w-0 border-0 transition-colors duration-150 ease-standard",
            "group/post hover:bg-surface-hover/70 focus-visible:bg-surface-hover/70",
            // The post above it and the skeleton before it share this gutter.
            usesThreadPadding || usesCommentPadding
              ? // The first row brings its own top; both together were 24px of
                // air above a comment and 14px below it.
                cn(FEED_POST_FRAME_PADDING_CLASS, !startsThread && "pt-3")
              : "px-0",
            isHighlightedNewPost &&
              "border-l-2 border-l-brand-500 bg-brand-500/5 dark:bg-brand-500/10",
            className
          )}
          post={post}
        >
          <PostContextRow
            aloneClassName={startsThread ? "-mb-1.5" : undefined}
            connector={
              showConnectorAbove ? "above" : isFirstInThread ? null : "feed"
            }
          />
          <div
            className={cn(
              "flex min-w-0 items-start gap-x-3 overflow-visible",
              startsThread && FEED_POST_INNER_CONTENT_FRAME_CLASS
            )}
          >
            <div className="relative w-9 shrink-0 self-stretch md:w-11">
              <PostAvatar post={post} />
              {showConnectorAbove ? (
                <div
                  aria-hidden
                  className={cn(
                    "absolute left-1/2 z-base w-[1.5px] -translate-x-1/2 rounded-full bg-border-strong",
                    usesThreadPadding ? "-top-3 h-2" : "-top-5 h-4"
                  )}
                />
              ) : null}
              {showConnectorBelow ? (
                <div
                  aria-hidden
                  className="absolute top-10 bottom-0 left-1/2 z-base w-[1.5px] -translate-x-1/2 rounded-full bg-border-strong md:top-12"
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1 overflow-visible">
              <PostHeader post={post} />
              {post.isDeleted ? (
                <HiddenPost type={post.__typename} />
              ) : (
                <ContentWarningGate post={post}>
                  <FeedPostBody post={post} showMore={showMore} />
                </ContentWarningGate>
              )}
              {post.isDeleted ? null : (
                <Suspense fallback={<PostActionsIconShell post={post} />}>
                  <PostActions post={post} />
                </Suspense>
              )}
            </div>
          </div>
        </PostWrapper>
      </FeedTranslateScopeProvider>
    </PostTranslateSlotProvider>
  );
};

export default memo(ThreadFeedRow);
