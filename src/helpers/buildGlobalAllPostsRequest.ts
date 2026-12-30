import { HEY_ONLY_APPS_POST_FILTER } from "@/data/constants";
import { PageSize, type PostsRequest, PostType } from "@/indexer/generated";

export const buildGlobalAllPostsRequest = (): PostsRequest => ({
  filter: {
    ...HEY_ONLY_APPS_POST_FILTER,
    postTypes: [PostType.Root, PostType.Quote]
  },
  pageSize: PageSize.Ten
});
