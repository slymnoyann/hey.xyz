import { HEY_ONLY_APPS_POST_FILTER } from "@/data/constants";
import {
  MainContentFocus,
  PageSize,
  type PostsRequest,
  PostType
} from "@/indexer/generated";

/** PostsRequest for video-only posts across one or more group feeds. */
export const buildHomeReelsGroupVideosRequest = (
  feedAddresses: readonly string[],
  cursor?: string | null
): PostsRequest => ({
  filter: {
    ...HEY_ONLY_APPS_POST_FILTER,
    feeds: feedAddresses.map((feed) => ({ feed })),
    metadata: {
      mainContentFocus: [MainContentFocus.Video, MainContentFocus.ShortVideo]
    },
    postTypes: [PostType.Root, PostType.Quote]
  },
  pageSize: PageSize.Ten,
  ...(cursor ? { cursor } : {})
});
