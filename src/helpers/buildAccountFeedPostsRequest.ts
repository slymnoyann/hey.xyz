import { HEY_ONLY_APPS_POST_FILTER } from "@/data/constants";
import { AccountFeedType } from "@/data/enums";
import { resolveSearchTopicToken } from "@/helpers/extractHashtagsFromContent";
import type { FeedPostsQueryVariant } from "@/helpers/feedQueryDocuments";
import {
  isLensSearchQueryLongEnough,
  normalizeSearchQuery
} from "@/helpers/normalizeSearchQuery";
import {
  MainContentFocus,
  PageSize,
  type PostsRequest,
  PostType
} from "@/indexer/generated";

type AccountFeedTabType =
  | AccountFeedType.Collects
  | AccountFeedType.Feed
  | AccountFeedType.Media
  | AccountFeedType.Replies;

const resolveAccountFeedPostTypes = (type: AccountFeedTabType): PostType[] => {
  switch (type) {
    case AccountFeedType.Feed:
      return [PostType.Root, PostType.Repost, PostType.Quote];
    case AccountFeedType.Replies:
      return [PostType.Comment];
    case AccountFeedType.Media:
      return [PostType.Root, PostType.Quote];
    default:
      return [PostType.Root, PostType.Comment, PostType.Repost, PostType.Quote];
  }
};

export const resolveAccountFeedQueryVariant = (
  type: AccountFeedTabType
): FeedPostsQueryVariant =>
  type === AccountFeedType.Replies ? "discussions" : "default";

export const resolveAccountFeedSearchQuery = (
  rawQuery?: string | null
): string => {
  if (!rawQuery) {
    return "";
  }

  const normalizedQuery = normalizeSearchQuery(rawQuery);
  const topicToken = resolveSearchTopicToken(normalizedQuery);

  return topicToken ?? normalizedQuery;
};

export const buildAccountFeedPostsRequest = (
  address: string,
  type: AccountFeedTabType,
  rawSearchQuery?: string | null
): PostsRequest => {
  const searchQuery = resolveAccountFeedSearchQuery(rawSearchQuery);

  return {
    filter: {
      ...HEY_ONLY_APPS_POST_FILTER,
      postTypes: resolveAccountFeedPostTypes(type),
      ...(type === AccountFeedType.Media && {
        metadata: {
          mainContentFocus: [
            MainContentFocus.Image,
            MainContentFocus.Audio,
            MainContentFocus.Video,
            MainContentFocus.ShortVideo
          ]
        }
      }),
      ...(type === AccountFeedType.Collects
        ? { collectedBy: { account: address } }
        : { authors: [address] }),
      ...(isLensSearchQueryLongEnough(searchQuery) ? { searchQuery } : {})
    },
    // Replies: larger first page (Palus parity). Other tabs stay Ten for LCP.
    // Search: larger page so keyword matches surface sooner.
    pageSize:
      type === AccountFeedType.Replies ||
      isLensSearchQueryLongEnough(searchQuery)
        ? PageSize.Fifty
        : PageSize.Ten
  };
};
