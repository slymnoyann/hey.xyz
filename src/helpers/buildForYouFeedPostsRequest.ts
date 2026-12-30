import { HEY_ONLY_APPS_POST_FILTER } from "@/data/constants";
import { PageSize, type PostsRequest, PostType } from "@/indexer/generated";

/** Lens rejects `PostsFilter.feeds` when longer than this. */
export const LENS_POSTS_FILTER_FEEDS_MAX = 50;

export const chunkFeedAddresses = (
  feedAddresses: readonly string[],
  chunkSize: number = LENS_POSTS_FILTER_FEEDS_MAX
): string[][] => {
  if (chunkSize <= 0) {
    return feedAddresses.length > 0 ? [[...feedAddresses]] : [];
  }

  if (feedAddresses.length === 0) {
    return [];
  }

  const chunks: string[][] = [];

  for (let offset = 0; offset < feedAddresses.length; offset += chunkSize) {
    chunks.push([...feedAddresses.slice(offset, offset + chunkSize)]);
  }

  return chunks;
};

export const buildForYouFeedPostsRequest = (
  feedAddresses: readonly string[]
): PostsRequest => ({
  filter: {
    ...HEY_ONLY_APPS_POST_FILTER,
    feeds: feedAddresses.map((feed) => ({ feed })),
    postTypes: [PostType.Root, PostType.Quote]
  },
  pageSize: PageSize.Ten
});
