import type { ApolloClient } from "@apollo/client";
import { POST_EXCLUSIVE_REACTION_VIEW_FRAGMENT } from "@/helpers/postReactionFragments";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { settleOptimisticPostReactionAfterNetwork } from "@/helpers/settleOptimisticPostReactionAfterNetwork";
import { gql } from "@/indexer/lazyGql";

const REFETCH_POST_REACTION_ACTION_COUNTS = gql`
  query RefetchPostReactionActionCounts($request: PostRequest!) {
    post(request: $request) {
      ...PostExclusiveReactionView
    }
  }
  ${POST_EXCLUSIVE_REACTION_VIEW_FRAGMENT}
`;

/**
 * Network-only refresh of Post.stats reaction totals + hasReacted flags.
 * Keeps the optimistic shadow until aggregates catch up. Does not refetch the feed.
 */
export const refetchPostReactionActionCounts = async (
  client: ApolloClient<object>,
  postId: string
): Promise<void> => {
  if (!postId) {
    return;
  }

  const result = await client.query({
    fetchPolicy: "network-only",
    query: REFETCH_POST_REACTION_ACTION_COUNTS,
    variables: { request: { post: postId } }
  });

  const post = result.data?.post;
  if (!post || post.__typename !== "Post") {
    return;
  }

  settleOptimisticPostReactionAfterNetwork(
    postId,
    {
      downvotes: sanitizePostStatCount(post.stats?.downvotes),
      upvotes: sanitizePostStatCount(post.stats?.upvotes)
    },
    {
      downvoted: false,
      upvoted: Boolean(post.operations?.hasUpvoted)
    }
  );
};
