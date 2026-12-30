import { useEffect } from "react";
import {
  clearNotificationAppBadge,
  setNotificationAppBadge
} from "@/helpers/notificationBadging";
import { computeNotificationBadgeDisplay } from "@/helpers/notifications/computeNotificationBadgeDisplay";
import useNotificationInboxData from "@/hooks/useNotificationInboxData";

interface NotificationBadgeState {
  hasNewNotifications: boolean;
  newNotificationCount: number;
  showDotOnly: boolean;
}

const useHasNewNotifications = ({
  enabled = true
}: {
  /** False for a nav item that draws no badge: no subscription, no app badge. */
  enabled?: boolean;
} = {}): NotificationBadgeState => {
  const { newCount } = useNotificationInboxData({ enabled });
  const badgeDisplay = computeNotificationBadgeDisplay(newCount);

  useEffect(() => {
    // A disabled instance reads empty counts; letting it clear the app badge
    // would fight the instance that actually tracks the inbox.
    if (!enabled) {
      return;
    }

    if (!badgeDisplay.hasNewNotifications) {
      clearNotificationAppBadge();
      return;
    }

    setNotificationAppBadge(badgeDisplay.newNotificationCount);
  }, [badgeDisplay, enabled]);

  return badgeDisplay;
};

export default useHasNewNotifications;
