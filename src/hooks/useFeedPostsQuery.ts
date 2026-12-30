import type { QueryHookOptions, QueryResult } from "@apollo/client";
import { FEED_LITE_FRAGMENT_ENABLED } from "@/data/constants";
import type { FeedPostsQueryVariant } from "@/helpers/feedQueryDocuments";
import {
  type PostsQuery,
  type PostsQueryVariables,
  usePostsDiscussionsFeedLiteQuery,
  usePostsFeedLiteQuery,
  usePostsHighlightsFeedLiteQuery,
  usePostsQuery
} from "@/indexer/generated";

type FeedPostsQueryResult = QueryResult<PostsQuery, PostsQueryVariables>;

type FeedPostsQueryOptions = QueryHookOptions<
  PostsQuery,
  PostsQueryVariables
> & {
  variables: PostsQueryVariables;
  /** @deprecated Prefer `variant`. */
  discussions?: boolean;
  variant?: FeedPostsQueryVariant;
};

const resolveVariant = (
  options: FeedPostsQueryOptions
): FeedPostsQueryVariant => {
  if (options.variant) {
    return options.variant;
  }

  if (options.discussions) {
    return "discussions";
  }

  return "default";
};

export const useFeedPostsQuery = (
  options: FeedPostsQueryOptions
): FeedPostsQueryResult => {
  const {
    discussions: _discussions,
    variant: _variant,
    ...queryOptions
  } = options;
  const variant = resolveVariant(options);
  const useLiteDiscussions =
    FEED_LITE_FRAGMENT_ENABLED && variant === "discussions";
  const useLiteHighlights =
    FEED_LITE_FRAGMENT_ENABLED && variant === "highlights";
  const useLiteDefault =
    FEED_LITE_FRAGMENT_ENABLED &&
    variant !== "discussions" &&
    variant !== "highlights";

  const fullQuery = usePostsQuery({
    ...queryOptions,
    skip: FEED_LITE_FRAGMENT_ENABLED || Boolean(queryOptions.skip)
  });
  const liteQuery = usePostsFeedLiteQuery({
    ...(queryOptions as Parameters<typeof usePostsFeedLiteQuery>[0]),
    skip: !useLiteDefault || Boolean(queryOptions.skip)
  });
  const liteDiscussionsQuery = usePostsDiscussionsFeedLiteQuery({
    ...(queryOptions as Parameters<typeof usePostsDiscussionsFeedLiteQuery>[0]),
    skip: !useLiteDiscussions || Boolean(queryOptions.skip)
  });
  const liteHighlightsQuery = usePostsHighlightsFeedLiteQuery({
    ...(queryOptions as Parameters<typeof usePostsHighlightsFeedLiteQuery>[0]),
    skip: !useLiteHighlights || Boolean(queryOptions.skip)
  });

  if (useLiteDiscussions) {
    return liteDiscussionsQuery as unknown as FeedPostsQueryResult;
  }

  if (useLiteHighlights) {
    return liteHighlightsQuery as unknown as FeedPostsQueryResult;
  }

  return (
    FEED_LITE_FRAGMENT_ENABLED ? liteQuery : fullQuery
  ) as FeedPostsQueryResult;
};
