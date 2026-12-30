import { HEY_ONLY_APPS_POST_FILTER } from "@/data/constants";
import { GroupProfileFeedType } from "@/data/enums";
import type { FeedPostsQueryVariant } from "@/helpers/feedQueryDocuments";
import {
  MainContentFocus,
  PageSize,
  type PostsRequest,
  PostType
} from "@/indexer/generated";

const resolveGroupFeedPostTypes = (type: GroupProfileFeedType): PostType[] => {
  switch (type) {
    case GroupProfileFeedType.Feed:
      return [PostType.Root, PostType.Repost, PostType.Quote];
    case GroupProfileFeedType.Replies:
      return [PostType.Comment, PostType.Quote];
    case GroupProfileFeedType.Media:
      return [PostType.Root, PostType.Quote];
    default:
      return [PostType.Root, PostType.Comment, PostType.Repost, PostType.Quote];
  }
};

export const resolveGroupFeedQueryVariant = (
  type: GroupProfileFeedType
): FeedPostsQueryVariant =>
  type === GroupProfileFeedType.Replies ? "discussions" : "default";

export const buildGroupFeedPostsRequest = (
  feed: string,
  type: GroupProfileFeedType
): PostsRequest => ({
  filter: {
    ...HEY_ONLY_APPS_POST_FILTER,
    feeds: [{ feed }],
    postTypes: resolveGroupFeedPostTypes(type),
    ...(type === GroupProfileFeedType.Media && {
      metadata: {
        mainContentFocus: [
          MainContentFocus.Image,
          MainContentFocus.Audio,
          MainContentFocus.Video,
          MainContentFocus.ShortVideo
        ]
      }
    })
  },
  pageSize: PageSize.Ten
});
