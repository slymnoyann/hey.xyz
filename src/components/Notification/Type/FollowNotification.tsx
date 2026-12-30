import NotificationRow from "@/components/Notification/NotificationRow";
import NotificationSentence from "@/components/Notification/NotificationSentence";
import Follow from "@/components/Shared/Account/Follow";
import { FOLLOW_BUTTON_HEIGHT_CLASS } from "@/components/Shared/Account/FollowUnfollowButton";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import { uniqueAccounts } from "@/helpers/notifications/uniqueAccounts";
import type { FollowNotificationFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface FollowNotificationProps {
  notification: FollowNotificationFragment;
}

const FollowNotification = ({ notification }: FollowNotificationProps) => {
  const { currentAccount } = useAccountStore();
  const accounts = uniqueAccounts(
    (notification.followers ?? []).map(({ account }) => account)
  );

  if (accounts.length === 0 || !currentAccount) {
    return null;
  }

  // Several at once open as a list, each with a button of their own.
  const [only] = accounts.length === 1 ? accounts : [];

  return (
    <NotificationRow
      accounts={accounts}
      action={
        only && !only.operations?.isFollowedByMe ? (
          <Follow
            account={only}
            buttonClassName={FOLLOW_BUTTON_HEIGHT_CLASS}
            onFollow={() => undefined}
            small
          />
        ) : null
      }
      kind="follow"
      timestamp={getNotificationTimestamp(notification)}
      title={
        <NotificationSentence
          accounts={accounts}
          many="notifications.followedMany"
          one="notifications.followed"
        />
      }
    />
  );
};

export default FollowNotification;
