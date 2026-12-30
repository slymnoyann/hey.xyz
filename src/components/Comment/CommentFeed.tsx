import { ChatBubbleLeftIcon } from "@heroicons/react/24/outline";
import { type ReactNode, useMemo } from "react";
import PostFeed from "@/components/Shared/Post/PostFeed";
import { usePostComments } from "@/context/PostCommentsContext";
import { usePostKeepAliveVisible } from "@/context/PostKeepAliveContext";
import { THREAD_FEED_GRID_CLASS } from "@/helpers/threadFeedGridClass";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import type { PostFragment } from "@/indexer/generated";
import type { PendingPublicationScope } from "@/store/non-persisted/post/usePendingPublicationsStore";
import CommentRepliesBranch from "./CommentRepliesBranch";
import NoneRelevantFeed from "./NoneRelevantFeed";

interface CommentFeedProps {
  /**
   * Skeleton owned by the post page so this lazy chunk and the post chunk do
   * not both pull a shared shimmer module (extra request on cold post loads).
   */
  loadingPlaceholder: ReactNode;
  postId: string;
  threadRootPost: PostFragment;
}

const CommentFeed = ({
  loadingPlaceholder,
  postId,
  threadRootPost
}: CommentFeedProps) => {
  const { t } = useLocale();
  const isPostVisible = usePostKeepAliveVisible();

  const {
    commentsEnabled,
    feeCheckUnavailable,
    feeVisibleRelevantComments,
    handleRelevantEndReached,
    heyRelevantComments,
    relevantCommentsLoading,
    relevantError,
    relevantHasMore
  } = usePostComments();

  const commentEmptyMessage =
    feeCheckUnavailable && heyRelevantComments.length > 0
      ? t("home.socialPaymentFeeCheckUnavailable")
      : t("comment.empty");

  const pendingScope = useMemo<PendingPublicationScope>(
    () => ({ parentPostId: postId, type: "comments" }),
    [postId]
  );

  useMainColumnScrollLock(Boolean(postId), relevantCommentsLoading, {
    hasContent: feeVisibleRelevantComments.length > 0
  });

  return (
    <PostFeed
      beforeCaughtUp={
        <NoneRelevantFeed postId={postId} threadRootPost={threadRootPost} />
      }
      caughtUpSubtitle={null}
      caughtUpTitle={t("comment.noMoreReplies")}
      emptyBelow={
        <NoneRelevantFeed postId={postId} threadRootPost={threadRootPost} />
      }
      emptyIcon={<ChatBubbleLeftIcon className="size-icon-3xl" />}
      emptyMessage={commentEmptyMessage}
      error={relevantError}
      errorTitle={t("comment.failedToLoad")}
      handleEndReached={handleRelevantEndReached}
      hasMore={relevantHasMore}
      isActive={isPostVisible}
      items={feeVisibleRelevantComments}
      loading={!commentsEnabled || relevantCommentsLoading}
      loadingPlaceholder={loadingPlaceholder}
      pendingScope={pendingScope}
      renderItem={(comment) => (
        <div className={THREAD_FEED_GRID_CLASS} key={comment.id}>
          <CommentRepliesBranch
            depth={0}
            expectedReplyCount={
              comment.__typename === "Post" ? comment.stats.comments : 0
            }
            parentCommentId={comment.id}
            rootComment={comment}
            threadRootPost={threadRootPost}
          />
        </div>
      )}
    />
  );
};

export default CommentFeed;
