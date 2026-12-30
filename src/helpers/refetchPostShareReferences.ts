import type { ApolloClient } from "@apollo/client";
import {
  PageSize,
  PostDocument,
  PostReferencesDocument,
  type PostReferencesRequest,
  PostReferenceType,
  PostVisibilityFilter,
  ReferenceRelevancyFilter,
  WhoReferencedPostDocument
} from "@/indexer/generated";

const buildVisiblePostShareReferencesRequest = (
  referencedPostId: string,
  referenceType: PostReferenceType,
  visibilityFilter = PostVisibilityFilter.Visible
): PostReferencesRequest => ({
  pageSize: PageSize.Fifty,
  referencedPost: referencedPostId,
  referenceTypes: [referenceType],
  relevancyFilter: ReferenceRelevancyFilter.Relevant,
  visibilityFilter
});

export const refetchPostShareReferences = async (
  client: ApolloClient<object>,
  referencedPostId: string
): Promise<void> => {
  if (!referencedPostId) {
    return;
  }

  await Promise.allSettled([
    client.query({
      fetchPolicy: "network-only",
      query: PostReferencesDocument,
      variables: {
        request: buildVisiblePostShareReferencesRequest(
          referencedPostId,
          PostReferenceType.RepostOf
        )
      }
    }),
    client.query({
      fetchPolicy: "network-only",
      query: PostReferencesDocument,
      variables: {
        request: buildVisiblePostShareReferencesRequest(
          referencedPostId,
          PostReferenceType.QuoteOf
        )
      }
    }),
    client.query({
      fetchPolicy: "network-only",
      query: PostDocument,
      variables: { request: { post: referencedPostId } }
    }),
    client.query({
      fetchPolicy: "network-only",
      query: WhoReferencedPostDocument,
      variables: {
        request: {
          pageSize: PageSize.Fifty,
          post: referencedPostId,
          referenceTypes: [PostReferenceType.RepostOf]
        }
      }
    })
  ]);
};
