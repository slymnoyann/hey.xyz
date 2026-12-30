import { isCrawler } from "@/helpers/isCrawler";
import {
  getRecordPostViewsFunctionUrl,
  getSupabaseConfig
} from "@/helpers/supabase/getSupabaseConfig";
import { postViewCountStore } from "@/store/non-persisted/post/usePostViewCountStore";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";

const POST_ID_PATTERN = /^[0-9]{1,80}$/;
const MAX_FETCH_IDS = 50;
/**
 * A row scrolling back into view does not need a newer number; an explicit
 * refresh passes `force`.
 */
const VIEW_COUNT_STALE_MS = 10 * 60_000;

export const isRecordablePostViewId = (value: unknown): value is string =>
  typeof value === "string" && POST_ID_PATTERN.test(value);

const uniqueRecordablePostIds = (postIds: readonly string[]): string[] => {
  const unique: string[] = [];
  const seen = new Set<string>();

  for (const postId of postIds) {
    if (!isRecordablePostViewId(postId) || seen.has(postId)) {
      continue;
    }

    seen.add(postId);
    unique.push(postId);
  }

  return unique;
};

const mergePostViewCounts = (counts: Record<string, number>): void => {
  postViewCountStore.getState().setCounts(counts);
};

export const fetchPostViewCounts = async (
  postIds: readonly string[]
): Promise<Record<string, number>> => {
  const config = getSupabaseConfig();
  const ids = uniqueRecordablePostIds(postIds).slice(0, MAX_FETCH_IDS);

  if (!config || ids.length === 0 || isCrawler()) {
    return {};
  }

  const params = new URLSearchParams({
    post_id: `in.(${ids.join(",")})`,
    select: "post_id,view_count"
  });

  const response = await fetch(
    `${config.url}/rest/v1/post_view_counts?${params.toString()}`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${config.anonKey}`,
        apikey: config.anonKey
      },
      priority: "low"
    }
  );

  if (!response.ok) {
    return {};
  }

  return settlePostViewCounts(ids, (await response.json()) as unknown[]);
};

/** Stores the answer for `ids`; an id without a row has no views yet. */
export const settlePostViewCounts = (
  ids: readonly string[],
  rows: readonly unknown[]
): Record<string, number> => {
  const counts: Record<string, number> = {};

  for (const id of ids) {
    counts[id] = 0;
  }

  for (const row of rows as Array<{
    post_id?: unknown;
    view_count?: unknown;
  }>) {
    if (typeof row.post_id !== "string") {
      continue;
    }

    const viewCount = Number(row.view_count);
    counts[row.post_id] = Number.isFinite(viewCount) ? viewCount : 0;
  }

  mergePostViewCounts(counts);
  return counts;
};

export const shouldRefreshPostViewCount = (postId: string): boolean => {
  const fetchedAt = postViewCountStore.getState().fetchedAt[postId];
  return fetchedAt == null || Date.now() - fetchedAt >= VIEW_COUNT_STALE_MS;
};

export const recordPostViews = async (
  postIds: readonly string[],
  authors?: Record<string, string>
): Promise<Record<string, number> | null> => {
  const config = getSupabaseConfig();
  const functionUrl = getRecordPostViewsFunctionUrl();
  const ids = uniqueRecordablePostIds(postIds);

  if (!config || !functionUrl || ids.length === 0) {
    return null;
  }

  const accessToken = hydrateAuthTokens().accessToken;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.anonKey}`,
    apikey: config.anonKey,
    "Content-Type": "application/json"
  };

  if (accessToken) {
    headers["X-Lens-Access-Token"] = accessToken;
  }

  const response = await fetch(functionUrl, {
    body: JSON.stringify({
      authors: authors && Object.keys(authors).length > 0 ? authors : undefined,
      postIds: ids
    }),
    headers,
    keepalive: true,
    method: "POST",
    priority: "low"
  });

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as {
    counts?: Record<string, number>;
  };
  const counts = payload.counts ?? {};
  mergePostViewCounts(counts);
  return counts;
};
