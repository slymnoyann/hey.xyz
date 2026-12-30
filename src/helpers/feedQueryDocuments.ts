import { FEED_LITE_FRAGMENT_ENABLED } from "@/data/constants";
import {
  PostsDiscussionsFeedLiteDocument,
  PostsDocument,
  PostsFeedLiteDocument,
  PostsHighlightsFeedLiteDocument,
  TimelineDocument,
  TimelineFeedLiteDocument
} from "@/indexer/generated";

export type FeedPostsQueryVariant = "default" | "discussions" | "highlights";

export const feedPostsDocument = FEED_LITE_FRAGMENT_ENABLED
  ? PostsFeedLiteDocument
  : PostsDocument;

export const feedTimelineDocument = FEED_LITE_FRAGMENT_ENABLED
  ? TimelineFeedLiteDocument
  : TimelineDocument;

export const resolveFeedPostsDocument = (
  variant: FeedPostsQueryVariant = "default"
) => {
  if (!FEED_LITE_FRAGMENT_ENABLED) {
    return PostsDocument;
  }

  if (variant === "discussions") {
    return PostsDiscussionsFeedLiteDocument;
  }

  if (variant === "highlights") {
    return PostsHighlightsFeedLiteDocument;
  }

  return PostsFeedLiteDocument;
};
