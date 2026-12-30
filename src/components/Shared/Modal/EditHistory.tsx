import { ClockIcon } from "@heroicons/react/24/outline";
import { useCallback } from "react";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import Markup from "@/components/Shared/Markup";
import PostEditHistoryShimmer from "@/components/Shared/Shimmer/PostEditHistoryShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { Caption } from "@/components/Shared/UI/Typography";
import formatLocalizedDateTime from "@/helpers/datetime/formatLocalizedDateTime";
import getPostData from "@/helpers/getPostData";
import { useLocale } from "@/hooks/useLocale";
import {
  PageSize,
  type PostEditsRequest,
  usePostEditsQuery
} from "@/indexer/generated";

interface EditHistoryProps {
  postId: string;
}

const EditHistory = ({ postId }: EditHistoryProps) => {
  const { t } = useLocale();

  const request: PostEditsRequest = {
    pageSize: PageSize.Fifty,
    post: postId
  };

  const { data, error, fetchMore, loading } = usePostEditsQuery({
    skip: !postId,
    variables: { request }
  });

  const edits = data?.postEdits.items ?? [];
  const pageInfo = data?.postEdits.pageInfo;
  const hasMore = pageInfo?.next;

  const handleEndReached = useCallback(async () => {
    if (!hasMore) {
      return;
    }

    await fetchMore({
      variables: { request: { ...request, cursor: pageInfo?.next } }
    });
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  if (loading) {
    return <PostEditHistoryShimmer />;
  }

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={error}
        title={t("post.editHistory.failedToLoad")}
      />
    );
  }

  if (!edits.length) {
    return (
      <div className="p-5">
        <EmptyState
          hideCard
          icon={<ClockIcon className="size-icon-3xl" />}
          message={t("post.editHistory.empty")}
        />
      </div>
    );
  }

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      {edits.map((edit, index) => {
        const content = getPostData(edit.metadata)?.content ?? "";

        return (
          <article
            className="divider border-border-default px-5 py-4"
            key={`${edit.timestamp}-${index}`}
          >
            <Caption className="mb-2">
              {formatLocalizedDateTime(edit.timestamp, "fullPost")}
            </Caption>
            <Markup className="markup linkify break-words text-sm">
              {content || t("post.editHistory.noContent")}
            </Markup>
          </article>
        );
      })}
      <ListLoadMoreFooter
        compact
        hasMore={Boolean(hasMore)}
        onLoadMore={handleEndReached}
      />
    </div>
  );
};

export default EditHistory;
