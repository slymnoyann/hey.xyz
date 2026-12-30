import { NotificationFeedType } from "@/data/enums";
import isNotificationUnread from "@/helpers/notifications/isNotificationUnread";
import { getNotificationTabsForType } from "@/helpers/notifications/notificationFeed";
import type { AnyNotificationFragment } from "@/types/notifications";

export type NotificationTabUnreadCounts = Record<NotificationFeedType, number>;

export const EMPTY_NOTIFICATION_TAB_UNREAD_COUNTS: NotificationTabUnreadCounts =
  {
    [NotificationFeedType.All]: 0,
    [NotificationFeedType.Comments]: 0,
    [NotificationFeedType.Likes]: 0,
    [NotificationFeedType.Mentions]: 0,
    [NotificationFeedType.PostActions]: 0,
    [NotificationFeedType.Tips]: 0
  };

export const countNotificationTabUnreadCounts = (
  notifications: AnyNotificationFragment[],
  lastSeenTimestamp: string,
  readIds: string[]
): NotificationTabUnreadCounts => {
  const counts = { ...EMPTY_NOTIFICATION_TAB_UNREAD_COUNTS };

  for (const notification of notifications) {
    if (
      !isNotificationUnread({
        lastSeenTimestamp,
        notification,
        readNotificationIds: readIds
      })
    ) {
      continue;
    }

    counts[NotificationFeedType.All] += 1;

    for (const tab of getNotificationTabsForType(notification)) {
      counts[tab] += 1;
    }
  }

  return counts;
};
