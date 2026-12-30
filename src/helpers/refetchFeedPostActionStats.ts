import type { ApolloClient } from "@apollo/client";
import {
  settleOptimisticShareDelta,
  syncOptimisticCommentWhenSettled
} from "@/helpers/optimisticShareStatActions";
import {
  clearPostActionStatsInFlight,
  filterStalePostActionIds,
  markPostActionStatsFresh,
  markPostActionStatsInFlight
} from "@/helpers/postActionFreshness";
import { isRepost } from "@/helpers/postHelpers";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { settleOptimisticPostReactionAfterNetwork } from "@/helpers/settleOptimisticPostReactionAfterNetwork";
import { ensurePostViewCounts } from "@/hooks/usePostViewCount";
import type { AnyPostFragment } from "@/indexer/generated";
import { PageSize } from "@/indexer/generated";
import { gql } from "@/indexer/lazyGql";
import { optimisticShareStatStore } from "@/store/non-persisted/post/useOptimisticShareStatStore";

const BATCH_SIZE = 50;
const DEFAULT_LIMIT = 50;

const REFETCH_FEED_POST_ACTION_STATS = gql`
  query RefetchFeedPostActionStats($request: PostsRequest!) {
    posts(request: $request) {
      items {
        ... on Post {
          id
          stats(request: { includeModeratorFlagged: false }) {
            bookmarks
            collects
            comments
            quotes
            reposts
            tips
            upvotes: reactions(request: { type: UPVOTE })
            downvotes: reactions(request: { type: DOWNVOTE })
          }
          operations {
            id
            hasBookmarked
            hasUpvoted: hasReacted(request: { type: UPVOTE })
            hasSimpleCollected
            hasTipped
            hasCommented {
              onChain
              optimistic
            }
            hasQuoted {
              onChain
              optimistic
            }
            hasReposted {
              onChain
              optimistic
            }
          }
        }
        ... on Repost {
          id
          repostOf {
            id
            stats(request: { includeModeratorFlagged: false }) {
              bookmarks
              collects
              comments
              quotes
              reposts
              tips
              upvotes: reactions(request: { type: UPVOTE })
              downvotes: reactions(request: { type: DOWNVOTE })
            }
            operations {
              id
              hasBookmarked
              hasUpvoted: hasReacted(request: { type: UPVOTE })
              hasSimpleCollected
              hasTipped
              hasCommented {
                onChain
                optimistic
              }
              hasQuoted {
                onChain
                optimistic
              }
              hasReposted {
                onChain
                optimistic
              }
            }
          }
        }
      }
    }
  }
`;

interface ActionStatsPost {
  __typename?: string;
  id?: string;
  operations?: {
    hasBookmarked?: boolean;
    hasSimpleCollected?: boolean;
    hasTipped?: boolean;
    hasUpvoted?: boolean;
  } | null;
  repostOf?: ActionStatsPost | null;
  stats?: {
    bookmarks?: number;
    collects?: number;
    comments?: number;
    downvotes?: number;
    quotes?: number;
    reposts?: number;
    tips?: number;
    upvotes?: number;
  } | null;
}

const settleOptimisticShareCountsAfterNetwork = (
  postId: string,
  stats: ActionStatsPost["stats"]
): void => {
  if (!stats) {
    return;
  }

  const shareState = optimisticShareStatStore.getState();

  const commentDelta = shareState.commentDeltas[postId] ?? 0;
  if (commentDelta > 0) {
    syncOptimisticCommentWhenSettled(
      postId,
      sanitizePostStatCount(stats.comments),
      commentDelta,
      shareState.commentBaselines[postId]
    );
  }

  settleOptimisticShareDelta(
    postId,
    "reposts",
    sanitizePostStatCount(stats.reposts)
  );
  settleOptimisticShareDelta(
    postId,
    "quotes",
    sanitizePostStatCount(stats.quotes)
  );
};

export const collectFeedPostActionStatIds = (
  posts: readonly AnyPostFragment[]
): string[] => {
  const ids: string[] = [];
  const seen = new Set<string>();

  for (const post of posts) {
    if (!post) {
      continue;
    }

    const id = isRepost(post) ? post.repostOf?.id : post.id;
    if (!id || seen.has(id)) {
      continue;
    }

    seen.add(id);
    ids.push(id);
  }

  return ids;
};

interface RefreshFeedPostActionStatsOptions {
  /** Skip the 20s freshness window (used by explicit manual soft refresh). */
  force?: boolean;
  /** Also refresh Supabase view counts for the same post IDs. */
  includeViews?: boolean;
  limit?: number;
  staleMs?: number;
}

/**
 * Network-only refresh of post action aggregates and viewer action flags
 * (likes, comments, quotes, reposts, bookmarks, collects, tips) in a single
 * lightweight batch without refetching feed lists or shifting scroll.
 */
export const refreshStalePostActionStats = async (
  client: ApolloClient<object>,
  postIds: readonly string[],
  options?: RefreshFeedPostActionStatsOptions
): Promise<void> => {
  if (postIds.length === 0) {
    return;
  }

  const limit = options?.limit ?? DEFAULT_LIMIT;
  const targetIds = filterStalePostActionIds(postIds, {
    force: options?.force,
    limit,
    staleMs: options?.staleMs
  });

  if (options?.includeViews !== false) {
    ensurePostViewCounts(postIds.slice(0, limit), { force: options?.force });
  }

  if (targetIds.length === 0) {
    return;
  }

  markPostActionStatsInFlight(targetIds);

  try {
    for (let offset = 0; offset < targetIds.length; offset += BATCH_SIZE) {
      const batchIds = targetIds.slice(offset, offset + BATCH_SIZE);
      const { data } = await client.query({
        fetchPolicy: "network-only",
        query: REFETCH_FEED_POST_ACTION_STATS,
        variables: {
          request: {
            filter: { posts: batchIds },
            pageSize: PageSize.Fifty
          }
        }
      });

      const items = (data?.posts?.items ?? []) as ActionStatsPost[];
      const returnedIds: string[] = [];

      for (const item of items) {
        const post = item.__typename === "Repost" ? item.repostOf : item;
        if (!post?.id) {
          continue;
        }

        returnedIds.push(post.id);
        settleOptimisticPostReactionAfterNetwork(
          post.id,
          {
            downvotes: sanitizePostStatCount(post.stats?.downvotes),
            upvotes: sanitizePostStatCount(post.stats?.upvotes)
          },
          {
            downvoted: false,
            upvoted: Boolean(post.operations?.hasUpvoted)
          }
        );
        settleOptimisticShareCountsAfterNetwork(post.id, post.stats);
      }

      // Mark requested batch IDs fresh even if one post was deleted/filtered
      // so we don't retry missing IDs on every subsequent transition.
      markPostActionStatsFresh(returnedIds.length > 0 ? returnedIds : batchIds);
      if (returnedIds.length < batchIds.length) {
        markPostActionStatsFresh(batchIds);
      }
    }
  } finally {
    clearPostActionStatsInFlight(targetIds);
  }
};

/**
 * Forced network refresh of feed action stats + views (used on explicit manual
 * soft refresh). Kept as a thin wrapper over `refreshStalePostActionStats`.
 */
export const refetchFeedPostActionStats = async (
  client: ApolloClient<object>,
  postIds: readonly string[],
  options?: { limit?: number }
): Promise<void> => {
  await refreshStalePostActionStats(client, postIds, {
    force: true,
    includeViews: true,
    limit: options?.limit
  });
};
