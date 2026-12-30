import { NotificationFeedType } from "@/data/enums";

export const NOTIFICATION_FEED_TAB_QUERY_KEY = "tab";

const NOTIFICATION_FEED_TAB_QUERY_VALUES: Record<NotificationFeedType, string> =
  {
    [NotificationFeedType.All]: "all",
    [NotificationFeedType.Comments]: "comments",
    [NotificationFeedType.Likes]: "likes",
    [NotificationFeedType.Mentions]: "mentions",
    [NotificationFeedType.PostActions]: "post-actions",
    [NotificationFeedType.Tips]: "tips"
  };

const QUERY_TO_NOTIFICATION_FEED_TAB = Object.fromEntries(
  Object.entries(NOTIFICATION_FEED_TAB_QUERY_VALUES).map(([type, query]) => [
    query,
    type as NotificationFeedType
  ])
) as Record<string, NotificationFeedType>;

export const notificationFeedTabToQuery = (
  feedType: NotificationFeedType
): string => NOTIFICATION_FEED_TAB_QUERY_VALUES[feedType];

export const parseNotificationFeedTabFromQuery = (
  value: string | null
): NotificationFeedType | null => {
  if (!value) {
    return null;
  }

  const normalized = value.toLowerCase();

  // Legacy tab query values (dislikes/likes) map to All.
  if (normalized === "dislikes" || normalized === "likes") {
    return NotificationFeedType.All;
  }

  return QUERY_TO_NOTIFICATION_FEED_TAB[normalized] ?? null;
};
