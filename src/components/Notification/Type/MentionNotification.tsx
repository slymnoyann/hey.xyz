import NotificationWordsRow from "@/components/Notification/NotificationWordsRow";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import type { MentionNotificationFragment } from "@/indexer/generated";

interface MentionNotificationProps {
  notification: MentionNotificationFragment;
}

const MentionNotification = ({ notification }: MentionNotificationProps) => (
  <NotificationWordsRow
    one={
      notification.post.commentOn
        ? "notifications.mentionedInComment"
        : "notifications.mentionedInPost"
    }
    post={notification.post}
    timestamp={getNotificationTimestamp(notification)}
  />
);

export default MentionNotification;
