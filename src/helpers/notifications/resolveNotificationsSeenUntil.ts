import { maxIsoTimestamp } from "@/helpers/notifications/maxIsoTimestamp";
import { resolveLastSeenNotificationTimestamp } from "@/helpers/notifications/resolveLastSeenNotificationTimestamp";

interface NotificationMarks {
  lastSeenNotificationTimestamps: Record<string, string>;
  seenNotificationTimestamps: Record<string, string>;
}

/**
 * Up to when nothing is worth a figure on the bell or a chime: marked as read,
 * or looked at in the list. The rows go by the first of the two alone.
 */
export const resolveNotificationsSeenUntil = (
  {
    lastSeenNotificationTimestamps,
    seenNotificationTimestamps
  }: NotificationMarks,
  address: string
): string => {
  const read = resolveLastSeenNotificationTimestamp(
    lastSeenNotificationTimestamps,
    address
  );

  return maxIsoTimestamp(read, seenNotificationTimestamps[address] ?? read);
};
