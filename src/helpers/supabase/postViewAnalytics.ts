import { readSharedLists } from "@/helpers/sharedLists";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";
import { isRecordablePostViewId } from "@/helpers/supabase/postViewCounts";

export interface PostViewTotals {
  lifetimeCount: number;
  postId: string;
  rangeCount: number;
}

export interface PostViewDailyPoint {
  /** UTC day key, `YYYY-MM-DD`. */
  dayKey: string;
  viewCount: number;
}

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const getSupabaseHeaders = (config: { anonKey: string }): HeadersInit => ({
  Accept: "application/json",
  Authorization: `Bearer ${config.anonKey}`,
  apikey: config.anonKey
});

const toCount = (value: unknown): number => {
  const parsed =
    typeof value === "number"
      ? value
      : Number.parseInt(String(value ?? ""), 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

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

const callRpc = async (
  functionName: string,
  body: Record<string, unknown>
): Promise<unknown[] | null> => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  try {
    const response = await fetch(`${config.url}/rest/v1/rpc/${functionName}`, {
      body: JSON.stringify(body),
      headers: {
        ...getSupabaseHeaders(config),
        "Content-Type": "application/json"
      },
      method: "POST"
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as unknown;

    return Array.isArray(payload) ? payload : null;
  } catch {
    return null;
  }
};

/**
 * Lifetime and in-range view counts per post. Post ids travel in the request
 * body, so there is no URL length ceiling and no client-side chunking.
 */
export const fetchPostViewTotals = async (
  postIds: readonly string[],
  since: string
): Promise<PostViewTotals[] | null> => {
  const ids = uniqueRecordablePostIds(postIds);

  if (ids.length === 0) {
    return [];
  }

  const payload = await callRpc("post_view_totals", {
    p_post_ids: ids,
    p_since: since
  });

  if (!payload) {
    return null;
  }

  const totals: PostViewTotals[] = [];

  for (const row of payload) {
    if (!row || typeof row !== "object") {
      continue;
    }

    const record = row as Record<string, unknown>;
    const postId = record.post_id;

    if (typeof postId !== "string") {
      continue;
    }

    totals.push({
      lifetimeCount: toCount(record.lifetime_count),
      postId,
      rangeCount: toCount(record.range_count)
    });
  }

  return totals;
};

/** Daily view totals aggregated across the given posts, ascending by day. */
export const fetchPostViewDailySeries = async (
  postIds: readonly string[],
  since: string
): Promise<PostViewDailyPoint[] | null> => {
  const ids = uniqueRecordablePostIds(postIds);

  if (ids.length === 0) {
    return [];
  }

  const payload = await callRpc("post_view_daily_series", {
    p_post_ids: ids,
    p_since: since
  });

  if (!payload) {
    return null;
  }

  const points: PostViewDailyPoint[] = [];

  for (const row of payload) {
    if (!row || typeof row !== "object") {
      continue;
    }

    const record = row as Record<string, unknown>;
    const dayKey = record.view_day;

    if (typeof dayKey !== "string" || !DAY_KEY_PATTERN.test(dayKey)) {
      continue;
    }

    points.push({ dayKey, viewCount: toCount(record.view_count) });
  }

  return points;
};

/**
 * Earliest day with recorded views. Daily buckets only exist from the rollup
 * rollout onwards, so this is the honest lower bound for the chart. `null`
 * means nothing has been recorded yet.
 */
export const fetchPostViewDataStart = async (): Promise<string | null> => {
  const config = getSupabaseConfig();

  if (!config) {
    return null;
  }

  try {
    const response = await fetch(
      `${config.url}/rest/v1/rpc/post_view_data_start`,
      {
        body: "{}",
        headers: {
          ...getSupabaseHeaders(config),
          "Content-Type": "application/json"
        },
        method: "POST"
      }
    );

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as unknown;

    if (typeof payload === "string" && DAY_KEY_PATTERN.test(payload)) {
      return payload;
    }

    // PostgREST may also shape a scalar function as a single-row object.
    if (Array.isArray(payload) && payload.length > 0) {
      const [row] = payload;

      if (row && typeof row === "object") {
        for (const value of Object.values(row)) {
          if (typeof value === "string" && DAY_KEY_PATTERN.test(value)) {
            return value;
          }
        }
      }
    }

    return null;
  } catch {
    return null;
  }
};

export interface PlatformViewTotals {
  /** Distinct posts that have received at least one view. */
  postCount: number;
  /** Total recorded views across every post. */
  totalCount: number;
}

/**
 * All-time platform totals, aggregated in Postgres so no post ids travel over
 * the wire. Sourced from the cumulative table, which spans the full history.
 * `null` means the request failed.
 */
export const fetchPlatformViewTotals =
  async (): Promise<PlatformViewTotals | null> => {
    const shared = (await readSharedLists())?.views;

    if (shared) {
      return shared;
    }

    const payload = await callRpc("post_view_platform_totals", {});

    if (!payload) {
      return null;
    }

    const [row] = payload;

    if (!row || typeof row !== "object") {
      return null;
    }

    const record = row as Record<string, unknown>;

    return {
      postCount: toCount(record.post_count),
      totalCount: toCount(record.total_count)
    };
  };
