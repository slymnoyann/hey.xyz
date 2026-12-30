import { HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT } from "@/data/highlightsFeed";

interface RankedPost {
  id: unknown;
}

/** Head posts the API no longer returns leave the order, not a hole in it. */
export const withoutMissingHead = (
  orderedIds: readonly string[],
  headPosts: readonly RankedPost[]
): string[] => {
  const headIds = new Set(headPosts.map((post) => String(post.id)));

  return orderedIds.filter(
    (id, index) =>
      index >= HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT || headIds.has(String(id))
  );
};

/** The next page of the ranked order, and which of its posts no longer exist. */
export const loadNextRankedPosts = async <T extends RankedPost>(
  orderedIds: readonly string[],
  loaded: Readonly<Record<string, unknown>>,
  fetchPosts: (ids: string[]) => Promise<T[]>
): Promise<{ missingIds: string[]; posts: T[] }> => {
  const ids = orderedIds
    .filter((id) => !loaded[id])
    .slice(0, HIGHLIGHTS_VIEWPORT_HYDRATE_COUNT);

  if (ids.length === 0) {
    return { missingIds: [], posts: [] };
  }

  const posts = await fetchPosts(ids);
  const found = new Set(posts.map((post) => String(post.id)));

  return { missingIds: ids.filter((id) => !found.has(id)), posts };
};
