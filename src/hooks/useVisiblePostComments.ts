import { useCallback, useEffect, useMemo } from "react";
import { buildPostCommentsRequest } from "@/helpers/buildPostCommentsRequest";
import {
  buildThreadVisibilityContext,
  filterVisibleThreadComments
} from "@/helpers/filterVisibleThreadReferences";
import { setObservedPostCommentFloor } from "@/helpers/observedPostCommentFloor";
import { useMutedWordsRevision } from "@/hooks/useMutedWordsRevision";
import { useSocialPaymentFeeFilteredAnyPosts } from "@/hooks/useSocialPaymentFeeFilteredFeeds";
import {
  type AnyPostFragment,
  PageSize,
  type PostFragment,
  PostReferenceType,
  PostVisibilityFilter,
  ReferenceRelevancyFilter,
  usePostReferencesQuery
} from "@/indexer/generated";
import useHiddenCommentFeedStore from "@/store/non-persisted/post/useHiddenCommentFeedStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface UseVisiblePostCommentsOptions {
  enabled?: boolean;
  notRelevantEnabled?: boolean;
  threadRootPost?: PostFragment | null;
}

export const useVisiblePostComments = (
  postId: string | undefined,
  options?: UseVisiblePostCommentsOptions
) => {
  const { showHiddenComments } = useHiddenCommentFeedStore();
  const { currentAccount } = useAccountStore();
  const mutedWordsRevision = useMutedWordsRevision();
  const enabled = Boolean(postId) && (options?.enabled ?? true);
  const notRelevantEnabled = options?.notRelevantEnabled ?? false;

  const threadVisibilityContext = useMemo(
    () => buildThreadVisibilityContext(options?.threadRootPost),
    [options?.threadRootPost]
  );

  const commentFeeFilterOptions = useMemo(
    () => ({
      threadRootPost: options?.threadRootPost,
      viewerAddress: currentAccount?.address
    }),
    [currentAccount?.address, options?.threadRootPost]
  );

  const visibilityFilter = showHiddenComments
    ? PostVisibilityFilter.Hidden
    : PostVisibilityFilter.Visible;
  // Hidden replies can sit in either relevancy bucket — mirror other clients.
  const relevantRelevancyFilter = showHiddenComments
    ? ReferenceRelevancyFilter.All
    : ReferenceRelevancyFilter.Relevant;

  const relevantRequest = useMemo(
    () =>
      postId
        ? buildPostCommentsRequest(postId, {
            relevancyFilter: relevantRelevancyFilter,
            visibilityFilter
          })
        : null,
    [postId, relevantRelevancyFilter, visibilityFilter]
  );

  const notRelevantRequest = useMemo(
    () =>
      postId
        ? buildPostCommentsRequest(postId, {
            relevancyFilter: ReferenceRelevancyFilter.NotRelevant,
            visibilityFilter
          })
        : null,
    [postId, visibilityFilter]
  );

  const {
    data: relevantData,
    error: relevantError,
    fetchMore: fetchMoreRelevant,
    loading: relevantLoading
  } = usePostReferencesQuery({
    fetchPolicy: "cache-and-network",
    skip: !enabled || !relevantRequest,
    variables: {
      request: relevantRequest ?? {
        pageSize: PageSize.Ten,
        referencedPost: "",
        referenceTypes: [PostReferenceType.CommentOn]
      }
    }
  });

  const {
    data: notRelevantData,
    fetchMore: fetchMoreNotRelevant,
    loading: notRelevantLoading
  } = usePostReferencesQuery({
    fetchPolicy: "cache-and-network",
    skip: !enabled || !notRelevantEnabled || !notRelevantRequest,
    variables: {
      request: notRelevantRequest ?? {
        pageSize: PageSize.Ten,
        referencedPost: "",
        referenceTypes: [PostReferenceType.CommentOn]
      }
    }
  });

  const relevantRows = (relevantData?.postReferences.items ??
    []) as AnyPostFragment[];
  const notRelevantRows = (notRelevantData?.postReferences.items ??
    []) as AnyPostFragment[];

  const heyRelevantComments = useMemo(
    () => filterVisibleThreadComments(relevantRows, threadVisibilityContext),
    [mutedWordsRevision, relevantRows, threadVisibilityContext]
  );

  const heyNotRelevantComments = useMemo(
    () => filterVisibleThreadComments(notRelevantRows, threadVisibilityContext),
    [mutedWordsRevision, notRelevantRows, threadVisibilityContext]
  );

  const { feeCheckUnavailable, visiblePosts: feeVisibleRelevantComments } =
    useSocialPaymentFeeFilteredAnyPosts(
      heyRelevantComments,
      enabled,
      commentFeeFilterOptions
    );

  const relevantPageInfo = relevantData?.postReferences.pageInfo;
  const relevantHasMore = Boolean(relevantPageInfo?.next);

  const notRelevantPageInfo = notRelevantData?.postReferences.pageInfo;
  const notRelevantHasMore = Boolean(notRelevantPageInfo?.next);

  const handleRelevantEndReached = useCallback(async () => {
    if (!relevantHasMore || !relevantRequest) {
      return;
    }

    await fetchMoreRelevant({
      variables: {
        request: {
          ...relevantRequest,
          cursor: relevantPageInfo?.next
        }
      }
    });
  }, [
    fetchMoreRelevant,
    relevantHasMore,
    relevantPageInfo?.next,
    relevantRequest
  ]);

  const handleNotRelevantEndReached = useCallback(async () => {
    if (!notRelevantHasMore || !notRelevantRequest) {
      return;
    }

    await fetchMoreNotRelevant({
      variables: {
        request: {
          ...notRelevantRequest,
          cursor: notRelevantPageInfo?.next
        }
      }
    });
  }, [
    fetchMoreNotRelevant,
    notRelevantHasMore,
    notRelevantPageInfo?.next,
    notRelevantRequest
  ]);

  const commentsCount =
    feeVisibleRelevantComments.length + heyNotRelevantComments.length;
  const relevantCommentsLoading = relevantLoading;
  const commentsLoading =
    relevantCommentsLoading || (notRelevantEnabled && notRelevantLoading);

  useEffect(() => {
    if (!enabled || showHiddenComments || !postId) {
      return;
    }

    if (relevantCommentsLoading && commentsCount === 0) {
      return;
    }

    setObservedPostCommentFloor(postId, commentsCount);
  }, [
    commentsCount,
    enabled,
    postId,
    relevantCommentsLoading,
    showHiddenComments
  ]);

  return {
    commentsCount,
    commentsLoading,
    feeCheckUnavailable,
    feeVisibleRelevantComments,
    handleNotRelevantEndReached,
    handleRelevantEndReached,
    heyNotRelevantComments,
    heyRelevantComments,
    notRelevantEnabled,
    notRelevantHasMore,
    notRelevantLoading,
    relevantCommentsLoading,
    relevantError,
    relevantHasMore
  };
};
