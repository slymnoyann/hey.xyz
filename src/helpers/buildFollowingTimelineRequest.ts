import { HOME_FEED_POST_FILTER } from "@/data/constants";
import {
  TimelineEventItemType,
  type TimelineRequest
} from "@/indexer/generated";

/** Following uses Lens `timeline`. `TimelineRequest` has no `pageSize` (unlike posts / highlights). */
const buildFollowingTimelineRequest = (
  accountAddress: string
): TimelineRequest => ({
  account: accountAddress,
  filter: {
    ...HOME_FEED_POST_FILTER,
    eventType: [
      TimelineEventItemType.Post,
      TimelineEventItemType.Comment,
      TimelineEventItemType.Quote,
      TimelineEventItemType.Repost
    ]
  }
});

export default buildFollowingTimelineRequest;
