import { NetworkStatus, useApolloClient } from "@apollo/client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildForYouFeedPostsRequest,
  chunkFeedAddresses
} from "@/helpers/buildForYouFeedPostsRequest";
import { feedPostsDocument } from "@/helpers/feedQueryDocuments";
import {
  mergeForYouFeedPosts,
  mergeForYouFeedRefreshHead
} from "@/helpers/mergeForYouFeedPosts";
import type {
  AnyPostFragment,
  PostsQuery,
  PostsRequest
} from "@/indexer/generated";

interface BatchCursorState {
  feeds: string[];
  nextCursor: string | null;
}

interface BatchPageResult {
  error?: Error;
  feeds: string[];
  items: AnyPostFragment[];
  nextCursor: string | null;
}

interface UseBatchedForYouFeedPostsOptions {
  feedAddresses: readonly string[];
  skip?: boolean;
}

interface UseBatchedForYouFeedPostsResult {
  error?: Error;
  fetchNextPage: () => Promise<void>;
  hasMore: boolean;
  isFetchingMore: boolean;
  loading: boolean;
  networkStatus: NetworkStatus;
  posts: AnyPostFragment[];
  refetch: () => Promise<void>;
}

const toError = (value: unknown): Error => {
  if (value instanceof Error) {
    return value;
  }

  return new Error(String(value));
};

const readCachedForYouBatchPage = (
  client: ReturnType<typeof useApolloClient>,
  feeds: readonly string[]
): BatchPageResult | null => {
  const request = buildForYouFeedPostsRequest(feeds);

  try {
    const data = client.readQuery<PostsQuery>({
      query: feedPostsDocument,
      variables: { request }
    });

    if (!data?.posts) {
      return null;
    }

    return {
      feeds: [...feeds],
      items: (data.posts.items ?? []) as AnyPostFragment[],
      nextCursor: data.posts.pageInfo?.next ?? null
    };
  } catch {
    return null;
  }
};

const fetchForYouBatchPage = async (
  client: ReturnType<typeof useApolloClient>,
  feeds: readonly string[],
  cursor?: string | null,
  forceNetwork = false
): Promise<BatchPageResult> => {
  const request: PostsRequest = cursor
    ? { ...buildForYouFeedPostsRequest(feeds), cursor }
    : buildForYouFeedPostsRequest(feeds);

  try {
    // client.query cannot use cache-and-network (Apollo error #18).
    // Page-1: cache-first (heal/refetch use network-only via forceNetwork).
    // Cursor pages must be network-only — posts keyArgs omit cursor, so
    // cache-first would reuse page-1 and never append the next page.
    const { data } = await client.query<PostsQuery>({
      fetchPolicy:
        forceNetwork || Boolean(cursor) ? "network-only" : "cache-first",
      query: feedPostsDocument,
      variables: { request }
    });

    return {
      feeds: [...feeds],
      items: (data?.posts?.items ?? []) as AnyPostFragment[],
      nextCursor: data?.posts?.pageInfo?.next ?? null
    };
  } catch (error) {
    return {
      error: toError(error),
      feeds: [...feeds],
      items: [],
      nextCursor: null
    };
  }
};

export const useBatchedForYouFeedPosts = ({
  feedAddresses,
  skip = false
}: UseBatchedForYouFeedPostsOptions): UseBatchedForYouFeedPostsResult => {
  const client = useApolloClient();
  const feedKey = feedAddresses.join("|");
  const chunks = useMemo(
    () => chunkFeedAddresses(feedKey ? feedKey.split("|") : []),
    [feedKey]
  );

  const [posts, setPosts] = useState<AnyPostFragment[]>([]);
  const [batchCursors, setBatchCursors] = useState<BatchCursorState[]>([]);
  const [error, setError] = useState<Error | undefined>();
  const [loading, setLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestIdRef = useRef(0);
  const batchCursorsRef = useRef(batchCursors);
  const refetchWaitersRef = useRef<Array<() => void>>([]);
  batchCursorsRef.current = batchCursors;

  const resolveRefetchWaiters = () => {
    const waiters = refetchWaitersRef.current;
    refetchWaitersRef.current = [];
    for (const resolve of waiters) {
      resolve();
    }
  };

  useEffect(() => {
    if (skip || chunks.length === 0) {
      requestIdRef.current += 1;
      setPosts([]);
      setBatchCursors([]);
      setError(undefined);
      setLoading(false);
      setIsFetchingMore(false);
      resolveRefetchWaiters();
      return;
    }

    const requestId = ++requestIdRef.current;
    const forceNetwork = reloadNonce > 0;
    setIsFetchingMore(false);
    setError(undefined);

    const applyPages = (pages: BatchPageResult[], keepExistingTail = false) => {
      const successful = pages.filter((page) => !page.error);
      const firstError = pages.find((page) => page.error)?.error;

      if (successful.length === 0) {
        if (!keepExistingTail) {
          setPosts([]);
          setBatchCursors([]);
        }
        setError(firstError);
        return false;
      }

      const incoming = mergeForYouFeedPosts(
        successful.flatMap((page) => page.items)
      );

      setPosts((previous) =>
        keepExistingTail
          ? mergeForYouFeedRefreshHead(incoming, previous)
          : incoming
      );
      setBatchCursors(
        pages.map((page) => ({
          feeds: page.feeds,
          nextCursor: page.error ? null : page.nextCursor
        }))
      );
      setError(successful.length < pages.length ? firstError : undefined);
      return true;
    };

    if (forceNetwork) {
      setLoading(true);
    } else {
      const cachedPages = chunks.map(
        (feeds) =>
          readCachedForYouBatchPage(client, feeds) ?? {
            feeds: [...feeds],
            items: [] as AnyPostFragment[],
            nextCursor: null as string | null
          }
      );
      const hasCachedItems = cachedPages.some((page) => page.items.length > 0);

      if (hasCachedItems) {
        applyPages(cachedPages);
        setLoading(false);
      } else {
        setLoading(true);
      }
    }

    void (async () => {
      try {
        const pages = await Promise.all(
          chunks.map((feeds) =>
            fetchForYouBatchPage(client, feeds, null, forceNetwork)
          )
        );

        if (requestId !== requestIdRef.current) {
          return;
        }

        applyPages(pages, forceNetwork);
        setLoading(false);

        // Background heal after cache-first paint (Apollo cannot cache-and-network).
        if (!forceNetwork) {
          const healed = await Promise.all(
            chunks.map((feeds) =>
              fetchForYouBatchPage(client, feeds, null, true)
            )
          );

          if (requestId !== requestIdRef.current) {
            return;
          }

          applyPages(healed);
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          resolveRefetchWaiters();
        }
      }
    })();

    return () => {
      requestIdRef.current += 1;
    };
  }, [chunks, client, reloadNonce, skip]);

  useEffect(() => {
    return () => {
      const waiters = refetchWaitersRef.current;
      refetchWaitersRef.current = [];
      for (const resolve of waiters) {
        resolve();
      }
    };
  }, []);

  const hasMore = useMemo(
    () => batchCursors.some((batch) => Boolean(batch.nextCursor)),
    [batchCursors]
  );

  const fetchNextPage = useCallback(async () => {
    const currentBatches = batchCursorsRef.current;
    if (
      skip ||
      isFetchingMore ||
      !currentBatches.some((batch) => batch.nextCursor)
    ) {
      return;
    }

    const requestId = requestIdRef.current;
    setIsFetchingMore(true);

    try {
      const pages = await Promise.all(
        currentBatches.map(async (batch) => {
          if (!batch.nextCursor) {
            return {
              feeds: batch.feeds,
              items: [] as AnyPostFragment[],
              nextCursor: null as string | null
            };
          }

          return fetchForYouBatchPage(client, batch.feeds, batch.nextCursor);
        })
      );

      if (requestId !== requestIdRef.current) {
        return;
      }

      const successful = pages.filter((page) => !page.error);
      const firstError = pages.find((page) => page.error)?.error;

      if (successful.length === 0) {
        setError(firstError);
        return;
      }

      setPosts((previous) =>
        mergeForYouFeedPosts([
          ...previous,
          ...successful.flatMap((page) => page.items)
        ])
      );
      setBatchCursors(
        currentBatches.map((batch, index) => {
          const page = pages[index];
          if (!batch.nextCursor) {
            return batch;
          }

          if (page.error) {
            return batch;
          }

          return {
            feeds: batch.feeds,
            nextCursor: page.nextCursor
          };
        })
      );
      setError(firstError);
    } finally {
      if (requestId === requestIdRef.current) {
        setIsFetchingMore(false);
      }
    }
  }, [client, isFetchingMore, skip]);

  const refetch = useCallback(async () => {
    await new Promise<void>((resolve) => {
      refetchWaitersRef.current.push(resolve);
      setReloadNonce((value) => value + 1);
    });
  }, []);

  const networkStatus = loading
    ? NetworkStatus.loading
    : isFetchingMore
      ? NetworkStatus.fetchMore
      : NetworkStatus.ready;

  return {
    error,
    fetchNextPage,
    hasMore,
    isFetchingMore,
    loading,
    networkStatus,
    posts,
    refetch
  };
};
