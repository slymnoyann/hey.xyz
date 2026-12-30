import { NotificationFeedType } from "@/data/enums";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import { countNotificationTabUnreadCounts } from "@/helpers/notifications/countNotificationTabUnreadCounts";
import isNotificationUnread from "@/helpers/notifications/isNotificationUnread";
import { prepareNotificationListItems } from "@/helpers/notifications/prepareNotificationListItems";
import { resolveNotificationsSeenUntil } from "@/helpers/notifications/resolveNotificationsSeenUntil";
import { notificationStore } from "@/store/persisted/useNotificationStore";
import type { AnyNotificationFragment } from "@/types/notifications";

export interface NotificationUnreadSnapshot {
  newestUnreadAtMs: number;
  unreadCount: number;
}

export const getNotificationUnreadSnapshot = (
  sourceItems: readonly AnyNotificationFragment[],
  viewerAddress: string
): NotificationUnreadSnapshot => {
  const notifications = prepareNotificationListItems(
    sourceItems,
    viewerAddress,
    NotificationFeedType.All
  );
  const state = notificationStore.getState();
  const { readNotificationIds } = state;
  // What the reader has looked at does not chime on the next visit either.
  const lastSeenTimestamp = resolveNotificationsSeenUntil(state, viewerAddress);
  const readIds = readNotificationIds[viewerAddress] ?? [];
  const unreadCount = countNotificationTabUnreadCounts(
    notifications,
    lastSeenTimestamp,
    readIds
  )[NotificationFeedType.All];

  let newestUnreadAtMs = 0;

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

    const timestamp = getNotificationTimestamp(notification);

    if (!timestamp) {
      continue;
    }

    const timestampMs = new Date(timestamp).getTime();

    if (Number.isFinite(timestampMs) && timestampMs > newestUnreadAtMs) {
      newestUnreadAtMs = timestampMs;
    }
  }

  return { newestUnreadAtMs, unreadCount };
};
