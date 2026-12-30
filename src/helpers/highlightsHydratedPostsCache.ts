import type { QueryClient } from "@tanstack/react-query";
import type { AnyPostFragment } from "@/indexer/generated";

export const HIGHLIGHTS_HYDRATED_POSTS_QUERY_KEY = [
  "highlightsHydratedPostsById"
] as const;

type HighlightsHydratedPostsById = Record<string, AnyPostFragment>;

export const readHighlightsHydratedPostsById = (
  queryClient: QueryClient
): HighlightsHydratedPostsById =>
  queryClient.getQueryData<HighlightsHydratedPostsById>(
    HIGHLIGHTS_HYDRATED_POSTS_QUERY_KEY
  ) ?? {};

export const writeHighlightsHydratedPosts = (
  queryClient: QueryClient,
  posts: readonly AnyPostFragment[]
): void => {
  if (posts.length === 0) {
    return;
  }

  queryClient.setQueryData<HighlightsHydratedPostsById>(
    HIGHLIGHTS_HYDRATED_POSTS_QUERY_KEY,
    (previous) => {
      const next = { ...(previous ?? {}) };

      for (const post of posts) {
        next[String(post.id)] = post;
      }

      return next;
    }
  );
};

/**
 * Contiguous hydrated prefix in final order. Stops at the first miss so later
 * cache fills never insert above already-painted rows (no list shift).
 */
export const resolveOrderedHydratedPosts = (
  orderedIds: readonly string[],
  byId: HighlightsHydratedPostsById
): AnyPostFragment[] => {
  const posts: AnyPostFragment[] = [];

  for (const id of orderedIds) {
    const post = byId[id];

    if (!post) {
      break;
    }

    posts.push(post);
  }

  return posts;
};
