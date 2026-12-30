import type { ApolloClient } from "@apollo/client";
import { writePostReactionStatusToCache } from "@/helpers/modifyPostReactionInCache";
import { hasOptimisticPostReactionState } from "@/helpers/optimisticPostReactionState";
import type { PostFragment } from "@/indexer/generated";
import {
  PostReactionStatusDocument,
  type PostReactionStatusQuery,
  PostReactionType
} from "@/indexer/generated";

interface SyncedPostReactionStatus {
  upvoted: boolean;
}

type PostReactionStatusEntry =
  PostReactionStatusQuery["postReactionStatus"][number];

export type { SyncedPostReactionStatus };

export const syncPostReactionsFromNetwork = async (
  client: ApolloClient<object>,
  postId: string,
  accountAddress: string,
  post?: PostFragment,
  options?: { writeReactionStatus?: boolean }
): Promise<SyncedPostReactionStatus> => {
  const writeReactionStatus = options?.writeReactionStatus ?? true;
  const pairs = [{ account: accountAddress, post: postId }];

  const upvoteResult = await client.query({
    fetchPolicy: "network-only",
    query: PostReactionStatusDocument,
    variables: {
      request: {
        filter: { anyOf: [PostReactionType.Upvote] },
        pairs
      }
    }
  });

  const upvoted =
    upvoteResult.data?.postReactionStatus.find(
      (entry: PostReactionStatusEntry) => String(entry.postId) === postId
    )?.result ?? false;

  if (post && writeReactionStatus && !hasOptimisticPostReactionState(post.id)) {
    writePostReactionStatusToCache(client.cache, post, {
      downvoted: false,
      upvoted
    });
  }

  return { upvoted };
};
