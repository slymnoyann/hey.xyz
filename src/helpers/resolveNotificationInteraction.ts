import { getNotificationHref } from "@/helpers/getNotificationHref";
import type { AccountLike } from "@/types/lensFragments";
import type { AnyNotificationFragment } from "@/types/notifications";

type NotificationInteraction =
  | { accounts: AccountLike[]; type: "followers-modal" }
  | { href: string; type: "navigate" };

export const resolveNotificationInteraction = (
  notification: AnyNotificationFragment
): NotificationInteraction | null => {
  if (notification.__typename === "FollowNotification") {
    const followers = notification.followers;

    if (!followers?.length) {
      return null;
    }

    if (followers.length === 1) {
      const href = getNotificationHref(notification);

      return href ? { href, type: "navigate" } : null;
    }

    return {
      accounts: followers.map((follower) => follower.account),
      type: "followers-modal"
    };
  }

  const href = getNotificationHref(notification);

  return href ? { href, type: "navigate" } : null;
};
