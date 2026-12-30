import type { ApolloClient } from "@apollo/client";
import { buildPostCommentsRequest } from "@/helpers/buildPostCommentsRequest";
import { isRepost } from "@/helpers/postHelpers";
import {
  runPrefetchOnce,
  shouldSkipNetworkPrefetch
} from "@/helpers/prefetchNavigationTarget";
import {
  type AnyPostFragment,
  PostReferencesDocument
} from "@/indexer/generated";

/**
 * Warm the first Relevant comments page when the reader commits to opening a
 * post (pointerdown / click). The panel reads with `cache-and-network`, so the
 * warmed entry paints the list immediately and refreshes in the background.
 *
 * Only intent-driven calls belong here: hover prefetch of every feed row would
 * fire a comment query per post.
 */
export const prefetchPostComments = (
  client: ApolloClient<object>,
  post: AnyPostFragment | null | undefined
): void => {
  if (!post || shouldSkipNetworkPrefetch()) {
    return;
  }

  const target = isRepost(post) ? post.repostOf : post;
  const postId = target?.id;

  if (!postId || target?.isDeleted) {
    return;
  }

  runPrefetchOnce(`comments:${postId}`, () =>
    client.query({
      fetchPolicy: "cache-first",
      query: PostReferencesDocument,
      variables: { request: buildPostCommentsRequest(postId) }
    })
  );
};
