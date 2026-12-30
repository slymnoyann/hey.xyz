import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import ThreadFeedRow from "@/components/Post/ThreadFeedRow";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import Spinner from "@/components/Shared/UI/Spinner";
import {
  buildThreadVisibilityContext,
  filterVisibleThreadComments
} from "@/helpers/filterVisibleThreadReferences";
import { setObservedPostCommentFloor } from "@/helpers/observedPostCommentFloor";
import { useLocale } from "@/hooks/useLocale";
import { usePostShareStats } from "@/hooks/usePostShareStats";
import { useSocialPaymentFeeFilteredAnyPosts } from "@/hooks/useSocialPaymentFeeFilteredFeeds";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { AnyPostFragment } from "@/indexer/generated";
import {
  PageSize,
  type PostFragment,
  type PostReferencesRequest,
  PostReferenceType,
  PostVisibilityFilter,
  ReferenceRelevancyFilter,
  usePostReferencesQuery
} from "@/indexer/generated";
import useHiddenCommentFeedStore from "@/store/non-persisted/post/useHiddenCommentFeedStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const MAX_COMMENT_THREAD_DEPTH = 12;

const resolveReplyCount = (post: AnyPostFragment | undefined): number => {
  if (!post || post.__typename !== "Post") {
    return 0;
  }

  return post.stats?.comments ?? 0;
};

interface CommentRepliesBranchProps {
  depth: number;
  parentCommentId: string;
  expectedReplyCount?: number;
  threadRootPost: PostFragment;
  rootComment?: AnyPostFragment;
}

const CommentRepliesBranch = ({
  depth,
  parentCommentId,
  expectedReplyCount = 0,
  threadRootPost,
  rootComment
}: CommentRepliesBranchProps) => {
  const { t } = useLocale();
  const { showHiddenComments } = useHiddenCommentFeedStore();
  const { currentAccount } = useAccountStore();
  const [isExpanded, setIsExpanded] = useState(false);

  const rootCommentPost =
    rootComment?.__typename === "Post" ? rootComment : null;
  const { comments: rootCommentCount } = usePostShareStats(rootCommentPost);
  const isBeyondMaxDepth = depth >= MAX_COMMENT_THREAD_DEPTH;
  const replyCountHint = rootCommentPost
    ? Math.max(resolveReplyCount(rootComment), rootCommentCount)
    : expectedReplyCount;
  const canExpandReplies = replyCountHint > 0;
  const shouldFetchReplies =
    isExpanded &&
    canExpandReplies &&
    !isBeyondMaxDepth &&
    Boolean(parentCommentId);

  const commentFeeFilterOptions = useMemo(
    () => ({
      threadRootPost,
      viewerAddress: currentAccount?.address
    }),
    [currentAccount?.address, threadRootPost]
  );

  const request: PostReferencesRequest = useMemo(
    () => ({
      pageSize: PageSize.Ten,
      referencedPost: parentCommentId,
      referenceTypes: [PostReferenceType.CommentOn],
      relevancyFilter: ReferenceRelevancyFilter.Relevant,
      visibilityFilter: showHiddenComments
        ? PostVisibilityFilter.Hidden
        : PostVisibilityFilter.Visible
    }),
    [parentCommentId, showHiddenComments]
  );

  const { data, error, fetchMore, loading } = usePostReferencesQuery({
    fetchPolicy: "cache-and-network",
    skip: !shouldFetchReplies,
    variables: { request }
  });

  const publicationRows = (data?.postReferences.items ??
    []) as AnyPostFragment[];
  const pageInfo = data?.postReferences.pageInfo;
  const hasMore = Boolean(pageInfo?.next);

  const threadVisibilityContext = useMemo(
    () => buildThreadVisibilityContext(threadRootPost),
    [threadRootPost]
  );

  const handleEndReached = useCallback(async () => {
    if (!hasMore || !pageInfo?.next) {
      return;
    }

    await fetchMore({
      variables: { request: { ...request, cursor: pageInfo.next } }
    });
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  const handleExpandReplies = useCallback(() => {
    setIsExpanded(true);
  }, []);

  const filtered = useMemo(
    () => filterVisibleThreadComments(publicationRows, threadVisibilityContext),
    [publicationRows, threadVisibilityContext]
  );

  const { visiblePosts: feeVisibleReplies } =
    useSocialPaymentFeeFilteredAnyPosts(
      filtered,
      shouldFetchReplies,
      commentFeeFilterOptions
    );

  useEffect(() => {
    if (!shouldFetchReplies || showHiddenComments || !parentCommentId) {
      return;
    }

    if (loading && feeVisibleReplies.length === 0) {
      return;
    }

    setObservedPostCommentFloor(parentCommentId, feeVisibleReplies.length);
  }, [
    feeVisibleReplies.length,
    loading,
    parentCommentId,
    shouldFetchReplies,
    showHiddenComments
  ]);

  if (isBeyondMaxDepth) {
    return rootComment ? (
      <ThreadFeedRow paddingVariant="comment" post={rootComment} />
    ) : null;
  }

  if (error) {
    return rootComment ? (
      <ThreadFeedRow paddingVariant="comment" post={rootComment} />
    ) : null;
  }

  const showBranchSpinner =
    shouldFetchReplies && loading && filtered.length === 0;
  const hasLoadedReplies = feeVisibleReplies.length > 0 || hasMore;
  const showExpandButton = canExpandReplies && !isExpanded;

  return (
    <>
      {rootComment ? (
        <ThreadFeedRow
          paddingVariant="comment"
          post={rootComment}
          showConnectorBelow={
            showExpandButton || showBranchSpinner || hasLoadedReplies
          }
        />
      ) : null}
      {showExpandButton ? (
        <div className="relative flex w-full items-center px-4 py-0.5 sm:px-5">
          <div className="relative flex w-9 shrink-0 self-stretch md:w-11">
            <span
              aria-hidden
              className="pointer-events-none absolute top-0 left-1/2 h-1/2 w-5 -translate-x-[0.75px] rounded-bl-well border-border-strong border-b-[1.5px] border-l-[1.5px] md:w-6"
            />
          </div>
          <button
            aria-label={formatTranslation(t("post.actions.commentsCount"), {
              count: String(replyCountHint)
            })}
            className="relative ml-3 inline-flex min-h-9 items-center rounded-control px-1.5 font-medium text-brand-text text-sm outline-none transition-colors duration-150 ease-standard before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] hover:bg-surface-hover focus-visible:bg-surface-hover"
            onClick={handleExpandReplies}
            type="button"
          >
            {formatTranslation(t("post.actions.commentsCount"), {
              count: String(replyCountHint)
            })}
          </button>
        </div>
      ) : null}
      {showBranchSpinner ? (
        <div className="flex w-full justify-center px-5 py-2">
          <Spinner size="sm" />
        </div>
      ) : null}
      {isExpanded
        ? feeVisibleReplies.map((reply, index) => {
            const nestedReplyCount = resolveReplyCount(reply);
            const hasNextSibling = index < feeVisibleReplies.length - 1;

            return (
              <Fragment key={reply.id}>
                <ThreadFeedRow
                  paddingVariant="comment"
                  post={reply}
                  showConnectorAbove
                  showConnectorBelow={nestedReplyCount > 0 || hasNextSibling}
                />
                {nestedReplyCount > 0 ? (
                  <CommentRepliesBranch
                    depth={depth + 1}
                    expectedReplyCount={nestedReplyCount}
                    parentCommentId={reply.id}
                    threadRootPost={threadRootPost}
                  />
                ) : null}
              </Fragment>
            );
          })
        : null}
      {isExpanded && hasMore ? (
        <ListLoadMoreFooter
          className="w-full px-5"
          compact
          disabled={loading}
          onLoadMore={handleEndReached}
        />
      ) : null}
    </>
  );
};

export default CommentRepliesBranch;
