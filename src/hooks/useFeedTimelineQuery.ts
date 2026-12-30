import type { QueryHookOptions, QueryResult } from "@apollo/client";
import { FEED_LITE_FRAGMENT_ENABLED } from "@/data/constants";
import {
  type TimelineQuery,
  type TimelineQueryVariables,
  useTimelineFeedLiteQuery,
  useTimelineQuery
} from "@/indexer/generated";

type FeedTimelineQueryResult = QueryResult<
  TimelineQuery,
  TimelineQueryVariables
>;

export const useFeedTimelineQuery = (
  options: QueryHookOptions<TimelineQuery, TimelineQueryVariables> & {
    variables: TimelineQueryVariables;
  }
): FeedTimelineQueryResult => {
  const fullQuery = useTimelineQuery({
    ...options,
    skip: FEED_LITE_FRAGMENT_ENABLED || Boolean(options.skip)
  });
  const liteQuery = useTimelineFeedLiteQuery({
    ...(options as Parameters<typeof useTimelineFeedLiteQuery>[0]),
    skip: !FEED_LITE_FRAGMENT_ENABLED || Boolean(options.skip)
  });

  return (
    FEED_LITE_FRAGMENT_ENABLED ? liteQuery : fullQuery
  ) as FeedTimelineQueryResult;
};
