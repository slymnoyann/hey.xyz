import type { ApolloClient } from "@apollo/client";
import { chunkFeedAddresses } from "@/helpers/buildForYouFeedPostsRequest";
import { buildHomeReelsGroupVideosRequest } from "@/helpers/buildHomeReelsGroupVideosRequest";
import { feedPostsDocument } from "@/helpers/feedQueryDocuments";
import { fetchJoinedGroupFeedAddresses } from "@/helpers/mediaLightbox/fetchJoinedGroupFeedAddresses";
import { getTargetPostForLightbox } from "@/helpers/mediaLightbox/getPostLightboxMediaItems";
import { collectVideoLightboxPosts } from "@/helpers/mediaLightbox/resolveMediaLightboxPosts";
import type { AnyPostFragment, PostsQuery } from "@/indexer/generated";
import { hasWatchedReelPost } from "@/store/persisted/useReelsWatchedStore";

/** Sentinel: batch still needs its first page fetch. */
const PENDING_FIRST_PAGE = "__pending__";

interface BatchCursorState {
  feeds: string[];
  nextCursor: string | null;
}

export interface HomeReelsLoaderSession {
  batches: BatchCursorState[];
  excludedPostIds: Set<string>;
  isFetchingMore: boolean;
}

interface HomeReelsInitialLoadResult {
  posts: AnyPostFragment[];
  session: HomeReelsLoaderSession | null;
}

/** Initial parallel pages to pull when Reels opens. */
const INITIAL_CHUNK_LIMIT = 3;

const shuffleInPlace = <T>(items: T[]): T[] => {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const current = items[index];
    items[index] = items[swapIndex] as T;
    items[swapIndex] = current as T;
  }

  return items;
};

const getPostId = (post: AnyPostFragment): string | null =>
  getTargetPostForLightbox(post)?.id ?? null;

const filterCandidateVideos = (
  posts: AnyPostFragment[],
  excludedPostIds: Set<string>
): AnyPostFragment[] => {
  const videos = collectVideoLightboxPosts(posts);
  const result: AnyPostFragment[] = [];

  for (const post of videos) {
    const id = getPostId(post);

    if (!id || excludedPostIds.has(id) || hasWatchedReelPost(id)) {
      continue;
    }

    excludedPostIds.add(id);
    result.push(post);
  }

  return result;
};

const fetchVideoBatchPage = async (
  client: ApolloClient<unknown>,
  feeds: readonly string[],
  cursor?: string | null
): Promise<{ items: AnyPostFragment[]; nextCursor: string | null }> => {
  const request = buildHomeReelsGroupVideosRequest(feeds, cursor);

  try {
    const { data } = await client.query<PostsQuery>({
      fetchPolicy: "network-only",
      query: feedPostsDocument,
      variables: { request }
    });

    return {
      items: (data?.posts?.items ?? []) as AnyPostFragment[],
      nextCursor: data?.posts?.pageInfo?.next ?? null
    };
  } catch {
    return { items: [], nextCursor: null };
  }
};

const isBatchActionable = (batch: BatchCursorState): boolean =>
  batch.nextCursor === PENDING_FIRST_PAGE || Boolean(batch.nextCursor);

export const hasMoreHomeReelsGroupVideos = (
  session: HomeReelsLoaderSession | null
): boolean => Boolean(session?.batches.some(isBatchActionable));

export const loadInitialHomeReelsGroupVideos = async (
  client: ApolloClient<unknown>,
  accountAddress: string,
  seedPostId: string | null
): Promise<HomeReelsInitialLoadResult> => {
  const feedAddresses = await fetchJoinedGroupFeedAddresses(
    client,
    accountAddress
  );

  if (feedAddresses.length === 0) {
    return { posts: [], session: null };
  }

  const shuffledFeeds = shuffleInPlace([...feedAddresses]);
  const chunks = chunkFeedAddresses(shuffledFeeds);
  const initialChunks = chunks.slice(0, INITIAL_CHUNK_LIMIT);
  const remainingChunks = chunks.slice(INITIAL_CHUNK_LIMIT);

  const pages = await Promise.all(
    initialChunks.map((feeds) => fetchVideoBatchPage(client, feeds, null))
  );

  const excludedPostIds = new Set<string>();

  if (seedPostId) {
    excludedPostIds.add(seedPostId);
  }

  const candidates = filterCandidateVideos(
    pages.flatMap((page) => page.items),
    excludedPostIds
  );

  shuffleInPlace(candidates);

  const session: HomeReelsLoaderSession = {
    batches: [
      ...pages.map((page, index) => ({
        feeds: [...(initialChunks[index] ?? [])],
        nextCursor: page.nextCursor
      })),
      ...remainingChunks.map((feeds) => ({
        feeds: [...feeds],
        nextCursor: PENDING_FIRST_PAGE
      }))
    ],
    excludedPostIds,
    isFetchingMore: false
  };

  return { posts: candidates, session };
};

export const fetchMoreHomeReelsGroupVideos = async (
  client: ApolloClient<unknown>,
  session: HomeReelsLoaderSession
): Promise<AnyPostFragment[]> => {
  if (session.isFetchingMore || !hasMoreHomeReelsGroupVideos(session)) {
    return [];
  }

  session.isFetchingMore = true;

  try {
    const pending = session.batches.filter(
      (batch) => batch.nextCursor === PENDING_FIRST_PAGE
    );
    const withCursor = session.batches.filter(
      (batch) =>
        Boolean(batch.nextCursor) && batch.nextCursor !== PENDING_FIRST_PAGE
    );

    const toFetch =
      pending.length > 0
        ? pending.slice(0, INITIAL_CHUNK_LIMIT)
        : withCursor.slice(0, INITIAL_CHUNK_LIMIT);

    if (toFetch.length === 0) {
      return [];
    }

    const pages = await Promise.all(
      toFetch.map((batch) =>
        fetchVideoBatchPage(
          client,
          batch.feeds,
          batch.nextCursor === PENDING_FIRST_PAGE ? null : batch.nextCursor
        )
      )
    );

    for (let index = 0; index < toFetch.length; index += 1) {
      const batch = toFetch[index];
      const page = pages[index];

      if (!batch || !page) {
        continue;
      }

      batch.nextCursor = page.nextCursor;
    }

    const candidates = filterCandidateVideos(
      pages.flatMap((page) => page.items),
      session.excludedPostIds
    );

    return shuffleInPlace(candidates);
  } finally {
    session.isFetchingMore = false;
  }
};
