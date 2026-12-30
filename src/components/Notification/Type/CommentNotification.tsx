import NotificationWordsRow from "@/components/Notification/NotificationWordsRow";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import type { CommentNotificationFragment } from "@/indexer/generated";

interface CommentNotificationProps {
  notification: CommentNotificationFragment;
}

const CommentNotification = ({ notification }: CommentNotificationProps) => (
  <NotificationWordsRow
    one="notifications.commentedOnPost"
    post={notification.comment}
    timestamp={getNotificationTimestamp(notification)}
  />
);

export default CommentNotification;
