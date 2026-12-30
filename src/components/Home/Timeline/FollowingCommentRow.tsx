import { memo, useEffect } from "react";
import SinglePost from "@/components/Post/SinglePost";
import ThreadFeedRow from "@/components/Post/ThreadFeedRow";
import { FEED_POST_FRAME_PADDING_CLASS } from "@/data/constants";
import cn from "@/helpers/cn";
import {
  type FollowingThreadRow,
  isDirectReply
} from "@/helpers/groupFollowingCommentThreads";
import { raiseObservedPostCommentFloor } from "@/helpers/observedPostCommentFloor";
import { THREAD_FEED_GRID_CLASS } from "@/helpers/threadFeedGridClass";

interface FollowingCommentRowProps {
  item: FollowingThreadRow;
}

/**
 * A comment row sits in the avatar gutter exactly like its parent post and its
 * siblings. Two rows are joined only when the second answers the first; when
 * intermediate replies sit between the root post and the shown dialogue, a
 * vertical 3-dot ellipsis in the avatar gutter bridges them instead of leaving
 * a disconnected card.
 */
const FollowingCommentRow = ({ item }: FollowingCommentRowProps) => {
  const rootPost = item.primary;
  const comments = item.comments ?? [];
  const rootId = String(rootPost.id);

  useEffect(() => {
    if (comments.length === 0) {
      return;
    }

    const directCountsByParent = new Map<string, number>();

    for (const comment of comments) {
      const parentId = comment.commentOn?.id;

      if (!parentId) {
        continue;
      }

      const key = String(parentId);
      directCountsByParent.set(key, (directCountsByParent.get(key) ?? 0) + 1);
    }

    for (const [parentId, directCount] of directCountsByParent) {
      raiseObservedPostCommentFloor(parentId, directCount);
    }
  }, [comments]);

  if (comments.length === 0) {
    return <SinglePost post={rootPost} timelineItem={item} />;
  }

  const firstCommentIsDirect = isDirectReply(comments[0], rootPost);
  const showGapEllipsis =
    Boolean(item.hasGapBeforeFirstComment) && !firstCommentIsDirect;

  return (
    <div className="border-border-subtle border-b">
      <SinglePost
        className="border-b-0"
        post={rootPost}
        showThreadConnector={firstCommentIsDirect}
        timelineItem={String(item.primary.id) === rootId ? item : undefined}
      />
      {showGapEllipsis ? (
        <div
          aria-hidden
          className={cn(
            FEED_POST_FRAME_PADDING_CLASS,
            "flex items-center py-1"
          )}
        >
          <div className="flex w-9 shrink-0 flex-col items-center gap-1 md:w-11">
            <span className="size-[3px] rounded-full bg-border-strong" />
            <span className="size-[3px] rounded-full bg-border-strong" />
            <span className="size-[3px] rounded-full bg-border-strong" />
          </div>
        </div>
      ) : null}
      <div className={cn(THREAD_FEED_GRID_CLASS, "border-b-0")}>
        {comments.map((comment, index) => {
          const isJoined = isDirectReply(
            comment,
            comments[index - 1] ?? rootPost
          );

          return (
            <ThreadFeedRow
              isFirstInThread={!isJoined}
              key={String(comment.id)}
              paddingVariant="comment"
              post={comment}
              showConnectorAbove={isJoined}
              showConnectorBelow={isDirectReply(comments[index + 1], comment)}
            />
          );
        })}
      </div>
    </div>
  );
};

export default memo(FollowingCommentRow);
