import {
  PageSize,
  type PostReferencesRequest,
  PostReferenceType,
  PostVisibilityFilter,
  ReferenceRelevancyFilter
} from "@/indexer/generated";

interface BuildPostCommentsRequestOptions {
  relevancyFilter?: ReferenceRelevancyFilter;
  visibilityFilter?: PostVisibilityFilter;
}

/**
 * Shared shape for a post's top-level comment page: the panel's first page,
 * "not relevant" page, and the click-intent prefetch must agree or the prefetch
 * warms a cache key nothing reads.
 */
export const buildPostCommentsRequest = (
  postId: string,
  {
    relevancyFilter = ReferenceRelevancyFilter.Relevant,
    visibilityFilter = PostVisibilityFilter.Visible
  }: BuildPostCommentsRequestOptions = {}
): PostReferencesRequest => ({
  pageSize: PageSize.Ten,
  referencedPost: postId,
  referenceTypes: [PostReferenceType.CommentOn],
  relevancyFilter,
  visibilityFilter
});
