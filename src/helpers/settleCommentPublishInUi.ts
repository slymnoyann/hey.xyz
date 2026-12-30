import type { ApolloClient } from "@apollo/client";
import { insertCommentIntoParentPostReferencesCache } from "@/helpers/insertCommentIntoParentPostReferencesCache";
import { setPostOperationOptimisticFlag } from "@/helpers/optimisticPostOperationsInCache";
import { syncOptimisticCommentWhenSettled } from "@/helpers/optimisticShareStatActions";
import { POST_SHARE_STATS_VIEW_FRAGMENT } from "@/helpers/postShareStatsFragment";
import { pollCommentThreadReferencesCatchUp } from "@/helpers/publish/pollCommentThreadReferencesCatchUp";
import { refetchPostCommentReferences } from "@/helpers/refetchPostCommentReferences";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { seedPostInApolloCache } from "@/helpers/seedApolloNavigationCache";
import { PostDocument, type PostFragment } from "@/indexer/generated";
import { optimisticShareStatStore } from "@/store/non-persisted/post/useOptimisticShareStatStore";

const refetchParentCommentStatsFromNetwork = async (
  client: ApolloClient<object>,
  parentPostId: string
): Promise<void> => {
  await Promise.allSettled([
    client.query({
      fetchPolicy: "network-only",
      query: PostDocument,
      variables: { request: { post: parentPostId } }
    }),
    refetchPostCommentReferences(client, parentPostId)
  ]);
};

const readParentCommentCountFromCache = (
  client: ApolloClient<object>,
  parentPostId: string,
  fallback: number
): number => {
  const postCacheId = client.cache.identify({
    __typename: "Post",
    id: parentPostId
  });

  if (!postCacheId) {
    return fallback;
  }

  const cachedPost = client.cache.readFragment<{
    stats?: { comments?: number | null } | null;
  }>({
    fragment: POST_SHARE_STATS_VIEW_FRAGMENT,
    fragmentName: "PostShareStatsView",
    id: postCacheId,
    returnPartialData: true
  });

  return sanitizePostStatCount(
    Math.max(fallback, cachedPost?.stats?.comments ?? 0)
  );
};

const settleParentCommentUi = async (
  client: ApolloClient<object>,
  parentPost: Pick<PostFragment, "id" | "operations" | "stats">
): Promise<void> => {
  await refetchParentCommentStatsFromNetwork(client, parentPost.id);

  const { commentBaselines, commentDeltas } =
    optimisticShareStatStore.getState();
  const commentDelta = commentDeltas[parentPost.id] ?? 0;
  const commentBaseline = commentBaselines[parentPost.id];
  const fallbackComments = sanitizePostStatCount(
    parentPost.stats?.comments ?? 0
  );
  const rawComments = readParentCommentCountFromCache(
    client,
    parentPost.id,
    fallbackComments
  );

  syncOptimisticCommentWhenSettled(
    parentPost.id,
    rawComments,
    commentDelta,
    commentBaseline
  );

  setPostOperationOptimisticFlag(
    client.cache,
    parentPost.operations,
    "hasCommented",
    true
  );
};

interface SettleCommentPublishInUiOptions {
  apolloClient: ApolloClient<object>;
  commentPost: PostFragment;
  logContext?: string;
  parentPost: Pick<PostFragment, "__typename" | "id" | "operations" | "stats">;
}

/**
 * Show the indexed comment in the thread ASAP, keep temporary +1 comment count
 * until Post.stats catches up, then refresh parent refs from the network.
 */
export const settleCommentPublishInUi = ({
  apolloClient,
  commentPost,
  logContext = "[createPost]",
  parentPost
}: SettleCommentPublishInUiOptions): void => {
  if (commentPost.__typename !== "Post" || !parentPost.id) {
    return;
  }

  seedPostInApolloCache(apolloClient, commentPost);
  insertCommentIntoParentPostReferencesCache(
    apolloClient,
    parentPost.id,
    commentPost
  );

  const commentPostId = String(commentPost.id);

  pollCommentThreadReferencesCatchUp({
    apolloClient,
    logContext,
    onSynced: () => {
      void settleParentCommentUi(apolloClient, parentPost);
    },
    onTimeout: () => {
      void settleParentCommentUi(apolloClient, parentPost);
    },
    parentPostId: parentPost.id,
    resolveCommentPostIds: () => [commentPostId]
  });
};
