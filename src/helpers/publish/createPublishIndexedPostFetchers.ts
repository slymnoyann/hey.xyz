import type { ApolloClient, LazyQueryExecFunction } from "@apollo/client";
import {
  logIndexedPostLookupDiagnostics,
  parseIndexedPostLookupResult
} from "@/helpers/publish/fetchIndexedPostForPublishPoll";
import type { FetchLensTransactionStatus } from "@/helpers/publish/waitForLensTransactionStatusFinished";
import type { PublishIndexedPostFetchers } from "@/helpers/waitForPostIndexedByTxHash";
import type {
  PostQuery,
  PostQueryVariables,
  TransactionStatusQuery
} from "@/indexer/generated";
import { TransactionStatusDocument } from "@/indexer/generated";

const createFetchLensTransactionStatus = (
  apolloClient: ApolloClient<unknown>
): FetchLensTransactionStatus => {
  return async (txHash) => {
    const { data } = await apolloClient.query<TransactionStatusQuery>({
      errorPolicy: "all",
      fetchPolicy: "network-only",
      query: TransactionStatusDocument,
      variables: { request: { txHash } }
    });

    const status = data?.transactionStatus;

    if (status?.__typename === "FinishedTransactionStatus") {
      return { outcome: "finished" };
    }

    if (status?.__typename === "FailedTransactionStatus") {
      return { failureReason: status.reason, outcome: "failed" };
    }

    return { outcome: "pending" };
  };
};

export const createPublishIndexedPostFetchers = (
  getPost: LazyQueryExecFunction<PostQuery, PostQueryVariables>,
  logContext: string,
  apolloClient?: ApolloClient<unknown>
): PublishIndexedPostFetchers => {
  const lookup = async (
    lookupKind: "postId" | "txHash",
    request: PostQueryVariables["request"]
  ) => {
    const result = await getPost({ variables: { request } });
    const parsed = parseIndexedPostLookupResult({
      data: result.data,
      errors: result.errors
    });
    logIndexedPostLookupDiagnostics(logContext, lookupKind, request, parsed);
    return parsed;
  };

  return {
    fetchByPostId: (postId) => lookup("postId", { post: postId }),
    fetchByTxHash: (txHash) => lookup("txHash", { txHash }),
    fetchTransactionStatus: apolloClient
      ? createFetchLensTransactionStatus(apolloClient)
      : undefined
  };
};
