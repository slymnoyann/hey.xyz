import { LENS_API_URL } from "@/data/constants";
import { HIGHLIGHTS_RANK_PAGE_BATCH_COUNT } from "@/data/highlightsFeed";
import { compactGraphql } from "@/helpers/compactGraphql";
import { dedupeById } from "@/helpers/dedupeById";
import { FEED_BOOTSTRAP_RANK_QUERY } from "@/helpers/feedBootstrapQueries";
import {
  getHighlightsRankPostTimestampMs,
  type HighlightsRankPost
} from "@/helpers/highlightsRankPosts";
import lensFetch from "@/helpers/lensFetch";

interface RankPagePayload {
  data?: {
    posts?: {
      items?: unknown[];
      pageInfo?: { next?: string | null };
    };
  };
}

export interface PlainRankScanResult {
  /**
   * False when a page failed or the scan was aborted. The plain path swallows
   * errors (a failed page reads as "no more pages"), so a caller that must not
   * paint a truncated rank window has to check this.
   */
  complete: boolean;
  nextCursor: string | null;
  posts: HighlightsRankPost[];
}

const postRankPage = async (
  request: Record<string, unknown>,
  signal?: AbortSignal
): Promise<RankPagePayload | null> => {
  try {
    const response = await lensFetch(LENS_API_URL, {
      body: JSON.stringify({
        query: compactGraphql(FEED_BOOTSTRAP_RANK_QUERY),
        variables: { request }
      }),
      credentials: "omit",
      headers: { "content-type": "application/json" },
      method: "POST",
      signal
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as RankPagePayload;
  } catch {
    return null;
  }
};

const readPagePosts = (
  payload: RankPagePayload | null
): HighlightsRankPost[] => {
  const items = payload?.data?.posts?.items;

  if (!Array.isArray(items)) {
    return [];
  }

  const posts: HighlightsRankPost[] = [];

  for (const item of items) {
    if (
      item &&
      typeof item === "object" &&
      (item as { __typename?: string }).__typename === "Post"
    ) {
      posts.push(item as HighlightsRankPost);
    }
  }

  return posts;
};

/**
 * Cursor-chained Discover rank scan without Apollo — for the early-feed path.
 * Pages cannot fan out in parallel (Lens cursors); the chain starts ASAP so it
 * overlaps the main React download.
 */
export const fetchHighlightsRankPagesPlain = async (
  request: Record<string, unknown>,
  options: {
    newerThanTimestampMs?: number;
    pageCount?: number;
    signal?: AbortSignal;
    startCursor?: string | null;
  } = {}
): Promise<PlainRankScanResult> => {
  const pageCount = options.pageCount ?? HIGHLIGHTS_RANK_PAGE_BATCH_COUNT;
  const { newerThanTimestampMs, signal, startCursor } = options;
  const merged: HighlightsRankPost[] = [];
  let cursor: string | undefined = startCursor ?? undefined;
  let nextCursor: string | null = null;
  let complete = true;

  for (let page = 0; page < pageCount; page++) {
    if (signal?.aborted) {
      complete = false;
      break;
    }

    const payload = await postRankPage(
      cursor ? { ...request, cursor } : request,
      signal
    );

    if (!payload?.data?.posts) {
      complete = false;
      nextCursor = null;
      break;
    }

    const pagePosts = readPagePosts(payload);

    if (newerThanTimestampMs === undefined) {
      merged.push(...pagePosts);
    } else {
      let sawOlder = false;

      for (const item of pagePosts) {
        if (getHighlightsRankPostTimestampMs(item) >= newerThanTimestampMs) {
          merged.push(item);
          continue;
        }

        sawOlder = true;
      }

      if (sawOlder) {
        nextCursor = null;
        break;
      }
    }

    const next = payload?.data?.posts?.pageInfo?.next;

    if (!next || pagePosts.length === 0) {
      nextCursor = null;
      break;
    }

    nextCursor = next;
    cursor = next;
  }

  return { complete, nextCursor, posts: dedupeById(merged) };
};

export default fetchHighlightsRankPagesPlain;
