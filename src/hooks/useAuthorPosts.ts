import { useApolloClient } from "@apollo/client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HEY_ONLY_APPS_POST_FILTER } from "@/data/constants";
import {
  ANALYTICS_PAGES_PER_TICK,
  ANALYTICS_POST_SAFETY_CEILING
} from "@/data/postAnalytics";
import { toTimestampMs } from "@/helpers/analytics/accountAnalyticsRange";
import { resolveFeedPostsDocument } from "@/helpers/feedQueryDocuments";
import { resolveTargetPostFromAny } from "@/helpers/postHelpers";
import { isRecordablePostViewId } from "@/helpers/supabase/postViewCounts";
import type { AnyPostFragment, PostsRequest } from "@/indexer/generated";
import { PageSize, PostType } from "@/indexer/generated";

const ANALYTICS_POST_TYPES = [PostType.Root, PostType.Quote];

export interface AuthorPost {
  id: string;
  post: AnyPostFragment;
  timestampMs: number | null;
}

export interface AuthorPostScan {
  /** True only when the runaway guard stopped the scan before the oldest post. */
  didHitCeiling: boolean;
  isError: boolean;
  isInitialLoading: boolean;
  isScanning: boolean;
  posts: AuthorPost[];
  retry: () => void;
}

type AuthorPostScanState = Omit<AuthorPostScan, "retry">;

const INITIAL_SCAN: AuthorPostScanState = {
  didHitCeiling: false,
  isError: false,
  isInitialLoading: true,
  isScanning: false,
  posts: []
};

interface PostsPagePayload {
  data?: {
    posts?: {
      items?: AnyPostFragment[];
      pageInfo?: { next?: unknown } | null;
    } | null;
  } | null;
}

const resolveAuthorPostsRequest = (address: string): PostsRequest => ({
  filter: {
    ...HEY_ONLY_APPS_POST_FILTER,
    authors: [address],
    postTypes: ANALYTICS_POST_TYPES
  },
  pageSize: PageSize.Fifty
});

const resolveNextCursor = (next: unknown): string | null =>
  typeof next === "string" && next.length > 0 ? next : null;

/**
 * Our own cleanup aborts in-flight requests. Whether Apollo surfaces that as a
 * bare `AbortError` or wraps it in an `ApolloError`, it is never a real failure.
 */
const isAbortError = (error: unknown): boolean => {
  let current: unknown = error;

  for (let depth = 0; depth < 4 && current != null; depth += 1) {
    if (typeof current !== "object") {
      return false;
    }

    const candidate = current as {
      cause?: unknown;
      name?: unknown;
      networkError?: unknown;
    };

    if (candidate.name === "AbortError") {
      return true;
    }

    current = candidate.networkError ?? candidate.cause;
  }

  return false;
};

/** Hands the main thread back between page batches so the UI never freezes. */
const yieldToBrowser = (): Promise<void> =>
  new Promise((resolve) => {
    window.setTimeout(resolve, 0);
  });

/**
 * Walks the author's posts newest-first. It covers every post, not only those
 * published in the selected range: an older post keeps collecting views, and
 * leaving it out made the range and all-time totals too low. Switching range
 * therefore never rescans. The scan is aborted on unmount.
 */
export const useAuthorPosts = (address: string | undefined): AuthorPostScan => {
  const apolloClient = useApolloClient();
  const postsDocument = useMemo(() => resolveFeedPostsDocument("default"), []);
  const [scan, setScan] = useState<AuthorPostScanState>(INITIAL_SCAN);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!address) {
      setScan({ ...INITIAL_SCAN, isInitialLoading: false });
      return;
    }

    let isActive = true;
    let didError = false;
    let isFinished = false;
    let didHitCeiling = false;
    let cursor: string | null = null;
    const collected: AuthorPost[] = [];
    const seenIds = new Set<string>();
    const controller = new AbortController();

    setScan(INITIAL_SCAN);

    const publish = (isScanning: boolean): void => {
      if (!isActive) {
        return;
      }

      setScan({
        didHitCeiling,
        isError: didError,
        isInitialLoading: false,
        isScanning,
        posts: [...collected]
      });
    };

    const fetchPage = async (): Promise<void> => {
      const request: PostsRequest = { ...resolveAuthorPostsRequest(address) };

      if (cursor) {
        request.cursor = cursor;
      }

      const result = (await apolloClient.query({
        context: {
          fetchOptions: { signal: controller.signal },
          // A retry issues a byte-identical first page. Without this it would
          // join the request we just aborted and fail.
          queryDeduplication: false
        },
        fetchPolicy: "no-cache",
        query: postsDocument,
        variables: { request }
      })) as PostsPagePayload;

      if (!isActive) {
        return;
      }

      const items = result.data?.posts?.items ?? [];
      cursor = resolveNextCursor(result.data?.posts?.pageInfo?.next);

      for (const item of items) {
        const target = resolveTargetPostFromAny(item);

        if (!target) {
          continue;
        }

        const postId = target.id;

        if (typeof postId !== "string" || !isRecordablePostViewId(postId)) {
          continue;
        }

        if (seenIds.has(postId)) {
          continue;
        }

        seenIds.add(postId);
        collected.push({
          id: postId,
          post: item,
          timestampMs: toTimestampMs(target.timestamp)
        });
      }

      if (items.length === 0 || !cursor) {
        isFinished = true;
        return;
      }

      if (collected.length >= ANALYTICS_POST_SAFETY_CEILING) {
        didHitCeiling = true;
        isFinished = true;
      }
    };

    const runScan = async (): Promise<void> => {
      try {
        while (isActive && !isFinished) {
          for (
            let page = 0;
            page < ANALYTICS_PAGES_PER_TICK && isActive && !isFinished;
            page += 1
          ) {
            await fetchPage();
          }

          publish(!isFinished);

          if (isActive && !isFinished) {
            await yieldToBrowser();
          }
        }
      } catch (error) {
        if (isActive && !controller.signal.aborted && !isAbortError(error)) {
          didError = true;
          console.error("[analytics] post scan failed", error);
        }
      }

      publish(false);
    };

    void runScan();

    return () => {
      isActive = false;
      controller.abort();
    };
  }, [address, apolloClient, attempt, postsDocument]);

  return { ...scan, retry };
};

export default useAuthorPosts;
