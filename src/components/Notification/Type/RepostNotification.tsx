import NotificationOwnPost from "@/components/Notification/NotificationOwnPost";
import NotificationPicture from "@/components/Notification/NotificationPicture";
import NotificationRow from "@/components/Notification/NotificationRow";
import NotificationSentence from "@/components/Notification/NotificationSentence";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import { uniqueAccounts } from "@/helpers/notifications/uniqueAccounts";
import type { RepostNotificationFragment } from "@/indexer/generated";

interface RepostNotificationProps {
  notification: RepostNotificationFragment;
}

const RepostNotification = ({ notification }: RepostNotificationProps) => {
  const accounts = uniqueAccounts(
    notification.reposts.map(({ account }) => account)
  );

  if (accounts.length === 0) {
    return null;
  }

  return (
    <NotificationRow
      accounts={accounts}
      aside={<NotificationPicture post={notification.post} />}
      kind="repost"
      preview={<NotificationOwnPost post={notification.post} />}
      timestamp={getNotificationTimestamp(notification)}
      title={
        <NotificationSentence
          accounts={accounts}
          many="notifications.repostedYourMany"
          one="notifications.repostedYour"
        />
      }
    />
  );
};

export default RepostNotification;
