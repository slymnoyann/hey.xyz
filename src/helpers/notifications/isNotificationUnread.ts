import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import { getNotificationStableId } from "@/helpers/notifications/notificationFeed";
import type { AnyNotificationFragment } from "@/types/notifications";

interface IsNotificationUnreadOptions {
  lastSeenTimestamp: string;
  notification: AnyNotificationFragment;
  readNotificationIds: string[];
}

const isNotificationUnread = ({
  lastSeenTimestamp,
  notification,
  readNotificationIds
}: IsNotificationUnreadOptions): boolean => {
  if (!("id" in notification)) {
    return false;
  }

  if (readNotificationIds.includes(getNotificationStableId(notification))) {
    return false;
  }

  const timestamp = getNotificationTimestamp(notification);

  if (!timestamp) {
    return false;
  }

  return new Date(timestamp) > new Date(lastSeenTimestamp);
};

export default isNotificationUnread;
