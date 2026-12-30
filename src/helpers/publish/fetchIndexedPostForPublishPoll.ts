import type { IndexedPublicationForSocialPaymentFee } from "@/hooks/useSocialPaymentFeeAfterIndexedPost";

export interface IndexedPostLookupResult {
  graphQLErrorMessages: string[];
  post: IndexedPublicationForSocialPaymentFee | null;
}

interface ApolloLikePostQueryResult {
  data?: { post?: IndexedPublicationForSocialPaymentFee | null } | null;
  errors?: ReadonlyArray<{ message: string }>;
}

export const parseIndexedPostLookupResult = (
  result: ApolloLikePostQueryResult
): IndexedPostLookupResult => {
  const graphQLErrorMessages =
    result.errors?.map((error) => error.message).filter(Boolean) ?? [];

  return {
    graphQLErrorMessages,
    post: result.data?.post ?? null
  };
};

export const logIndexedPostLookupDiagnostics = (
  logContext: string,
  lookup: "postId" | "txHash",
  request: { post?: string; txHash?: string },
  result: IndexedPostLookupResult
): void => {
  if (result.post) {
    return;
  }

  if (result.graphQLErrorMessages.length > 0) {
    console.warn(`${logContext} indexer post lookup GraphQL errors`, {
      graphQLErrorMessages: result.graphQLErrorMessages,
      lookup,
      request
    });
    return;
  }

  console.debug(`${logContext} indexer post lookup miss`, {
    lookup,
    request
  });
};
