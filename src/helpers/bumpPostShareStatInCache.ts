import type { ApolloCache } from "@apollo/client";
import { getStoreKeyName, isReference } from "@apollo/client/utilities";
import { bumpPostReactionCountsFilterRevision } from "@/helpers/postReactionCountsFilterRevision";
import {
  adjustPostStatCount,
  sanitizePostStatCount
} from "@/helpers/sanitizePostStatCount";
import type { PostFragment } from "@/indexer/generated";
import { PostReactionType } from "@/indexer/generated";

export type PostShareStatField = "comments" | "quotes" | "reposts";

interface PostReactionStatsSnapshot {
  downvotes?: number;
  upvotes?: number;
}

const UPVOTE_REACTIONS_CACHE_KEY = getStoreKeyName("reactions", {
  request: { type: PostReactionType.Upvote }
});

const DOWNVOTE_REACTIONS_CACHE_KEY = getStoreKeyName("reactions", {
  request: { type: PostReactionType.Downvote }
});

/**
 * `cache.extract()` serializes the whole normalized store and is O(cache
 * size). Feed filters and per-post stat hooks call the readers below once per
 * post, so without memoization a single filter pass over a deep feed performs
 * hundreds of full-store extractions and freezes the main thread. Snapshots
 * are shared within the current microtask and invalidated on every stat write.
 */
let cacheSnapshotMemo: {
  cache: ApolloCache<unknown>;
  snapshot: Record<string, unknown>;
} | null = null;

export const invalidateCacheSnapshotMemo = (): void => {
  cacheSnapshotMemo = null;
};

const getCacheSnapshot = (
  cache: ApolloCache<unknown>
): Record<string, unknown> => {
  if (cacheSnapshotMemo?.cache === cache) {
    return cacheSnapshotMemo.snapshot;
  }

  const snapshot = cache.extract() as Record<string, unknown>;
  cacheSnapshotMemo = { cache, snapshot };
  queueMicrotask(invalidateCacheSnapshotMemo);

  return snapshot;
};

const readReactionStatField = (
  stats: Record<string, unknown> | undefined,
  field: "downvotes" | "upvotes"
): number | undefined => {
  if (!stats) {
    return undefined;
  }

  const reactionsKey =
    field === "upvotes"
      ? UPVOTE_REACTIONS_CACHE_KEY
      : DOWNVOTE_REACTIONS_CACHE_KEY;
  const value = stats[reactionsKey] ?? stats[field];

  if (value == null) {
    return undefined;
  }

  return sanitizePostStatCount(value as number);
};

export const readPostReactionStatsFromCache = (
  cache: ApolloCache<unknown>,
  postId: string
): PostReactionStatsSnapshot | null => {
  const id = cache.identify({ __typename: "Post", id: postId });
  if (!id) {
    return null;
  }

  const extracted = getCacheSnapshot(cache)[id] as
    | { stats?: Record<string, unknown> | { __ref: string } }
    | undefined;
  const stats = extracted?.stats;

  if (!stats || isReference(stats)) {
    return null;
  }

  const upvotes = readReactionStatField(stats, "upvotes");
  const downvotes = readReactionStatField(stats, "downvotes");

  if (upvotes === undefined && downvotes === undefined) {
    return null;
  }

  return { downvotes, upvotes };
};

export const bumpPostShareStatInCache = (
  cache: ApolloCache<unknown>,
  post: Pick<PostFragment, "id" | "__typename">,
  field: PostShareStatField,
  delta = 1
): void => {
  cache.modify({
    fields: {
      stats: (existingData) => ({
        ...existingData,
        [field]: adjustPostStatCount(existingData?.[field], delta)
      })
    },
    id: cache.identify(post)
  });
  invalidateCacheSnapshotMemo();
};

export const setPostShareStatsInCache = (
  cache: ApolloCache<unknown>,
  postId: string,
  stats: {
    comments?: number;
    quotes?: number;
    reposts?: number;
    tips?: number;
  }
): void => {
  const id = cache.identify({ __typename: "Post", id: postId });
  if (!id) {
    return;
  }

  cache.modify({
    fields: {
      stats: (existingData) => ({
        ...(existingData && !isReference(existingData) ? existingData : {}),
        ...(stats.comments !== undefined
          ? { comments: sanitizePostStatCount(stats.comments) }
          : {}),
        ...(stats.reposts !== undefined
          ? { reposts: sanitizePostStatCount(stats.reposts) }
          : {}),
        ...(stats.quotes !== undefined
          ? { quotes: sanitizePostStatCount(stats.quotes) }
          : {}),
        ...(stats.tips !== undefined
          ? { tips: sanitizePostStatCount(stats.tips) }
          : {})
      })
    },
    id
  });
  invalidateCacheSnapshotMemo();
};

export const setPostReactionStatsInCache = (
  cache: ApolloCache<unknown>,
  postId: string,
  stats: { downvotes?: number; upvotes?: number }
): void => {
  const id = cache.identify({ __typename: "Post", id: postId });
  if (!id) {
    return;
  }

  const existing = readPostReactionStatsFromCache(cache, postId);
  const updates: Record<string, number> = {};

  if (stats.upvotes !== undefined) {
    const upvotes = sanitizePostStatCount(stats.upvotes);

    if (existing?.upvotes !== upvotes) {
      updates.upvotes = upvotes;
      updates[UPVOTE_REACTIONS_CACHE_KEY] = upvotes;
    }
  }

  if (stats.downvotes !== undefined) {
    const downvotes = sanitizePostStatCount(stats.downvotes);

    if (existing?.downvotes !== downvotes) {
      updates.downvotes = downvotes;
      updates[DOWNVOTE_REACTIONS_CACHE_KEY] = downvotes;
    }
  }

  // Skipping no-op writes matters: every revision bump re-runs the dominance
  // filter over the entire feed, which is the main source of scroll jank when
  // background verification confirms already-correct counts.
  if (Object.keys(updates).length === 0) {
    return;
  }

  cache.modify({
    fields: {
      stats: (existingData) => ({
        ...(existingData && !isReference(existingData) ? existingData : {}),
        __typename: "PostStats",
        ...updates
      })
    },
    id
  });
  invalidateCacheSnapshotMemo();
  bumpPostReactionCountsFilterRevision(postId);
};
