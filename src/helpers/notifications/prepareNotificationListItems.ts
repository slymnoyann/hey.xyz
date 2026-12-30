import { NotificationFeedType } from "@/data/enums";
import {
  collapseOverlappingFollowNotifications,
  collapseOverlappingPostNotifications,
  expandIndividualReactionNotifications,
  expandIndividualTipNotifications,
  filterReactionNotificationForFeedTab,
  filterVisibleNotifications,
  isTipNotification,
  sortNotificationsByTimestamp
} from "@/helpers/notifications/notificationFeed";
import type { AnyNotificationFragment } from "@/types/notifications";

interface PreparedNotificationBaseCache {
  items: readonly AnyNotificationFragment[];
  prepared: AnyNotificationFragment[];
  viewerAddress?: string;
}

let preparedBaseCache: PreparedNotificationBaseCache | null = null;

const getPreparedNotificationBase = (
  items: readonly AnyNotificationFragment[],
  viewerAddress?: string
): AnyNotificationFragment[] => {
  if (
    preparedBaseCache &&
    preparedBaseCache.items === items &&
    preparedBaseCache.viewerAddress === viewerAddress
  ) {
    return preparedBaseCache.prepared;
  }

  const prepared = collapseOverlappingFollowNotifications(
    collapseOverlappingPostNotifications(
      expandIndividualReactionNotifications(
        expandIndividualTipNotifications(
          filterVisibleNotifications(
            sortNotificationsByTimestamp(items),
            viewerAddress
          )
        )
      )
    )
  );

  preparedBaseCache = {
    items,
    prepared,
    viewerAddress
  };

  return prepared;
};

export const prepareNotificationListItems = (
  items: readonly AnyNotificationFragment[],
  viewerAddress?: string,
  feedType: NotificationFeedType = NotificationFeedType.All
): AnyNotificationFragment[] => {
  const prepared = getPreparedNotificationBase(items, viewerAddress);

  if (feedType === NotificationFeedType.Tips) {
    return prepared.filter(isTipNotification);
  }

  if (feedType === NotificationFeedType.Likes) {
    return prepared.flatMap((notification) => {
      const filtered = filterReactionNotificationForFeedTab(
        notification,
        feedType
      );
      return filtered ? [filtered] : [];
    });
  }

  return prepared;
};

export const countPreparedNotificationListItems = (
  items: readonly unknown[],
  viewerAddress?: string,
  feedType: NotificationFeedType = NotificationFeedType.All
): number =>
  prepareNotificationListItems(
    items as AnyNotificationFragment[],
    viewerAddress,
    feedType
  ).length;

export const isSparseNotificationFeedType = (
  feedType: NotificationFeedType
): boolean =>
  feedType === NotificationFeedType.Likes ||
  feedType === NotificationFeedType.Tips;
