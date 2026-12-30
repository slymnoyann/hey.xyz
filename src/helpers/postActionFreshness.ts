/**
 * Action aggregates (likes, comments, reposts, bookmarks, views) stay trusted
 * for this window after a network response lands. Returning to a kept-alive
 * feed, switching tabs, or restoring a cached page past this window silently
 * revalidates ONLY the currently visible posts in one lightweight batch.
 */
export const POST_ACTION_STATS_STALE_MS = 20_000;

const lastFreshAtByPostId = new Map<string, number>();
const inFlightPostIds = new Set<string>();

/** Prevent unbounded growth across long sessions. */
const MAX_TRACKED_POST_IDS = 2000;

const pruneOldEntriesIfNeeded = (): void => {
  if (lastFreshAtByPostId.size <= MAX_TRACKED_POST_IDS) {
    return;
  }

  const removeCount = lastFreshAtByPostId.size - MAX_TRACKED_POST_IDS;
  let removed = 0;

  for (const key of lastFreshAtByPostId.keys()) {
    lastFreshAtByPostId.delete(key);
    removed += 1;

    if (removed >= removeCount) {
      break;
    }
  }
};

export const markPostActionStatsFresh = (
  postIds: readonly string[],
  at = Date.now()
): void => {
  for (const postId of postIds) {
    if (!postId) {
      continue;
    }

    const previous = lastFreshAtByPostId.get(postId);

    if (previous !== undefined && previous > at) {
      continue;
    }

    // Re-insert so Map iteration order tracks recency for pruning.
    if (previous !== undefined) {
      lastFreshAtByPostId.delete(postId);
    }

    lastFreshAtByPostId.set(postId, at);
  }

  pruneOldEntriesIfNeeded();
};

export const markPostActionStatsStale = (postIds: readonly string[]): void => {
  for (const postId of postIds) {
    if (postId) {
      lastFreshAtByPostId.delete(postId);
    }
  }
};

export const isPostActionStatsStale = (
  postId: string,
  now = Date.now(),
  staleMs = POST_ACTION_STATS_STALE_MS
): boolean => {
  if (!postId) {
    return false;
  }

  const lastFreshAt = lastFreshAtByPostId.get(postId);

  return lastFreshAt == null || now - lastFreshAt >= staleMs;
};

export const filterStalePostActionIds = (
  postIds: readonly string[],
  options?: {
    force?: boolean;
    limit?: number;
    now?: number;
    staleMs?: number;
  }
): string[] => {
  const force = options?.force === true;
  const limit = options?.limit ?? Number.POSITIVE_INFINITY;
  const now = options?.now ?? Date.now();
  const staleMs = options?.staleMs ?? POST_ACTION_STATS_STALE_MS;
  const result: string[] = [];
  const seen = new Set<string>();

  for (const postId of postIds) {
    if (!postId || seen.has(postId) || inFlightPostIds.has(postId)) {
      continue;
    }

    if (!force && !isPostActionStatsStale(postId, now, staleMs)) {
      continue;
    }

    seen.add(postId);
    result.push(postId);

    if (result.length >= limit) {
      break;
    }
  }

  return result;
};

export const markPostActionStatsInFlight = (
  postIds: readonly string[]
): void => {
  for (const postId of postIds) {
    if (postId) {
      inFlightPostIds.add(postId);
    }
  }
};

export const clearPostActionStatsInFlight = (
  postIds: readonly string[]
): void => {
  for (const postId of postIds) {
    if (postId) {
      inFlightPostIds.delete(postId);
    }
  }
};

export const resetPostActionFreshnessForTests = (): void => {
  lastFreshAtByPostId.clear();
  inFlightPostIds.clear();
};

interface MaybePostNode {
  __typename?: unknown;
  comments?: unknown;
  id?: unknown;
  primary?: unknown;
  quoteOf?: unknown;
  repostOf?: unknown;
  stats?: unknown;
}

const collectFromPostNode = (node: unknown, ids: Set<string>): void => {
  if (!node || typeof node !== "object") {
    return;
  }

  const record = node as MaybePostNode;

  if (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    record.stats !== null &&
    typeof record.stats === "object"
  ) {
    ids.add(record.id);
  }

  if (record.repostOf) {
    collectFromPostNode(record.repostOf, ids);
  }

  if (record.quoteOf) {
    collectFromPostNode(record.quoteOf, ids);
  }

  if (record.primary) {
    collectFromPostNode(record.primary, ids);
  }

  if (Array.isArray(record.comments)) {
    for (const comment of record.comments) {
      collectFromPostNode(comment, ids);
    }
  }
};

const CONNECTION_KEYS = [
  "posts",
  "timeline",
  "timelineHighlights",
  "postBookmarks",
  "postReferences"
] as const;

/**
 * Extracts post IDs whose `stats` block arrived in a GraphQL network payload.
 * Lightweight non-stat queries (notifications, slug lookups) are ignored so
 * they never falsely mark action counts as fresh.
 */
export const collectFreshPostStatIdsFromGraphqlData = (
  data: unknown
): string[] => {
  if (!data || typeof data !== "object") {
    return [];
  }

  const root = data as Record<string, unknown>;
  const ids = new Set<string>();

  if (root.post) {
    collectFromPostNode(root.post, ids);
  }

  for (const key of CONNECTION_KEYS) {
    const connection = root[key];

    if (!connection || typeof connection !== "object") {
      continue;
    }

    const items = (connection as { items?: unknown }).items;

    if (!Array.isArray(items)) {
      continue;
    }

    for (const item of items) {
      collectFromPostNode(item, ids);
    }
  }

  return [...ids];
};
