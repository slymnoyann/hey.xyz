import type { ApolloClient } from "@apollo/client";
import type { AnyPostFragment } from "@/indexer/generated";
import {
  PageSize,
  PostReferencesDocument,
  type PostReferencesRequest,
  PostReferenceType,
  PostVisibilityFilter,
  ReferenceRelevancyFilter
} from "@/indexer/generated";

const buildCommentReferencesRequest = (
  referencedPostId: string,
  relevancyFilter: ReferenceRelevancyFilter,
  visibilityFilter = PostVisibilityFilter.Visible
): PostReferencesRequest => ({
  pageSize: PageSize.Ten,
  referencedPost: referencedPostId,
  referenceTypes: [PostReferenceType.CommentOn],
  relevancyFilter,
  visibilityFilter
});

const fetchPostCommentReferenceItems = async (
  client: ApolloClient<object>,
  referencedPostId: string,
  relevancyFilter: ReferenceRelevancyFilter
): Promise<AnyPostFragment[]> => {
  const result = await client.query({
    fetchPolicy: "network-only",
    query: PostReferencesDocument,
    variables: {
      request: buildCommentReferencesRequest(referencedPostId, relevancyFilter)
    }
  });

  return (result.data?.postReferences.items ?? []) as AnyPostFragment[];
};

export const queryPostCommentReferenceItems = async (
  client: ApolloClient<object>,
  referencedPostId: string
): Promise<AnyPostFragment[]> => {
  if (!referencedPostId) {
    return [];
  }

  const [relevantItems, notRelevantItems] = await Promise.all([
    fetchPostCommentReferenceItems(
      client,
      referencedPostId,
      ReferenceRelevancyFilter.Relevant
    ),
    fetchPostCommentReferenceItems(
      client,
      referencedPostId,
      ReferenceRelevancyFilter.NotRelevant
    )
  ]);

  return [...relevantItems, ...notRelevantItems];
};

export const refetchPostCommentReferences = async (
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
        request: buildCommentReferencesRequest(
          referencedPostId,
          ReferenceRelevancyFilter.Relevant
        )
      }
    }),
    client.query({
      fetchPolicy: "network-only",
      query: PostReferencesDocument,
      variables: {
        request: buildCommentReferencesRequest(
          referencedPostId,
          ReferenceRelevancyFilter.NotRelevant
        )
      }
    })
  ]);
};
