import { ChevronDownIcon, ChevronUpIcon } from "@heroicons/react/24/outline";
import { useCallback, useState } from "react";
import CommentRepliesBranch from "@/components/Comment/CommentRepliesBranch";
import PostFeed from "@/components/Shared/Post/PostFeed";
import Card from "@/components/Shared/UI/Card";
import Spinner from "@/components/Shared/UI/Spinner";
import StackedAvatars from "@/components/Shared/UI/StackedAvatars";
import { usePostComments } from "@/context/PostCommentsContext";
import { TRANSFORMS } from "@/data/constants";
import getAvatar from "@/helpers//getAvatar";
import cn from "@/helpers/cn";
import { FEED_CARD_SQUARE_CLASS } from "@/helpers/surfaceLayers";
import { THREAD_FEED_GRID_CLASS } from "@/helpers/threadFeedGridClass";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";

interface NoneRelevantFeedProps {
  postId: string;
  threadRootPost: PostFragment;
}

const NoneRelevantFeed = ({ threadRootPost }: NoneRelevantFeedProps) => {
  const { t } = useLocale();
  const [showMore, setShowMore] = useState(false);

  const {
    enableNotRelevant,
    feeVisibleRelevantComments,
    handleNotRelevantEndReached,
    heyNotRelevantComments,
    notRelevantEnabled,
    notRelevantHasMore,
    notRelevantLoading,
    relevantCommentsLoading,
    relevantHasMore
  } = usePostComments();

  const totalComments = threadRootPost.stats?.comments ?? 0;
  const maybeHasNotRelevant =
    totalComments > feeVisibleRelevantComments.length ||
    heyNotRelevantComments.length > 0 ||
    notRelevantHasMore;

  const handleToggleShowMore = useCallback(() => {
    if (!showMore) {
      enableNotRelevant();
      setShowMore(true);
      return;
    }

    setShowMore(false);
  }, [enableNotRelevant, showMore]);

  if (relevantCommentsLoading || relevantHasMore) {
    return null;
  }

  if (
    notRelevantEnabled &&
    !notRelevantLoading &&
    heyNotRelevantComments.length === 0 &&
    !notRelevantHasMore
  ) {
    return null;
  }

  if (!notRelevantEnabled && !maybeHasNotRelevant) {
    return null;
  }

  return (
    <>
      <Card
        className={cn(
          FEED_CARD_SQUARE_CLASS,
          "flex cursor-pointer items-center justify-center space-x-2.5 p-5"
        )}
        onClick={handleToggleShowMore}
      >
        {heyNotRelevantComments.length > 0 ? (
          <StackedAvatars
            avatars={heyNotRelevantComments.map((comment) =>
              getAvatar(comment.author, TRANSFORMS.AVATAR_TINY)
            )}
            limit={5}
          />
        ) : null}
        <div>{showMore ? t("comment.hideMore") : t("comment.showMore")}</div>
        {showMore ? (
          <ChevronUpIcon className="size-icon-sm" />
        ) : (
          <ChevronDownIcon className="size-icon-sm" />
        )}
      </Card>
      {showMore && notRelevantLoading && heyNotRelevantComments.length === 0 ? (
        <div className="flex w-full justify-center px-5 py-4">
          <Spinner size="sm" />
        </div>
      ) : null}
      {showMore && heyNotRelevantComments.length > 0 ? (
        <PostFeed
          cardClassName="md:bg-surface-raised"
          emptyIcon={null}
          emptyMessage=""
          errorTitle={t("comment.failedToLoadMore")}
          handleEndReached={handleNotRelevantEndReached}
          hasMore={notRelevantHasMore}
          items={heyNotRelevantComments}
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
      ) : null}
    </>
  );
};

export default NoneRelevantFeed;
