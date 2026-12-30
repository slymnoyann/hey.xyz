import NotificationOwnPost from "@/components/Notification/NotificationOwnPost";
import NotificationPicture from "@/components/Notification/NotificationPicture";
import NotificationRow from "@/components/Notification/NotificationRow";
import NotificationSentence from "@/components/Notification/NotificationSentence";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import { selectUpvotedReactionAccounts } from "@/helpers/notifications/selectUpvotedReactionAccounts";
import { uniqueAccounts } from "@/helpers/notifications/uniqueAccounts";
import type { ReactionNotificationFragment } from "@/indexer/generated";

interface ReactionNotificationProps {
  notification: ReactionNotificationFragment;
}

const ReactionNotification = ({ notification }: ReactionNotificationProps) => {
  const accounts = uniqueAccounts(
    selectUpvotedReactionAccounts(notification).map(({ account }) => account)
  );

  if (accounts.length === 0) {
    return null;
  }

  const { post } = notification;

  return (
    <NotificationRow
      accounts={accounts}
      aside={<NotificationPicture post={post} />}
      kind="like"
      preview={<NotificationOwnPost post={post} />}
      timestamp={getNotificationTimestamp(notification)}
      title={
        <NotificationSentence
          accounts={accounts}
          many={
            post.commentOn
              ? "notifications.likedCommentMany"
              : "notifications.likedYourMany"
          }
          one={
            post.commentOn
              ? "notifications.likedComment"
              : "notifications.likedYour"
          }
        />
      }
    />
  );
};

export default ReactionNotification;
