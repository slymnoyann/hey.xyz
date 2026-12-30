const NOTIFICATIONS_UNREAD_BASELINE_ISO = "1970-01-01T00:00:00.000Z";

export const resolveLastSeenNotificationTimestamp = (
  lastSeenNotificationTimestamps: Record<string, string>,
  address: string
): string =>
  lastSeenNotificationTimestamps[address] ?? NOTIFICATIONS_UNREAD_BASELINE_ISO;
