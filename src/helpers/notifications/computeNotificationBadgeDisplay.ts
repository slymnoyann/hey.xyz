interface NotificationBadgeDisplay {
  hasNewNotifications: boolean;
  newNotificationCount: number;
  showDotOnly: boolean;
}

export const computeNotificationBadgeDisplay = (
  unreadCount: number
): NotificationBadgeDisplay => {
  if (unreadCount <= 0) {
    return {
      hasNewNotifications: false,
      newNotificationCount: 0,
      showDotOnly: false
    };
  }

  return {
    hasNewNotifications: true,
    newNotificationCount: unreadCount,
    showDotOnly: false
  };
};
