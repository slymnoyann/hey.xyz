import NotificationWordsRow from "@/components/Notification/NotificationWordsRow";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import type { QuoteNotificationFragment } from "@/indexer/generated";

interface QuoteNotificationProps {
  notification: QuoteNotificationFragment;
}

const QuoteNotification = ({ notification }: QuoteNotificationProps) => (
  <NotificationWordsRow
    one="notifications.quotedPost"
    post={notification.quote}
    timestamp={getNotificationTimestamp(notification)}
  />
);

export default QuoteNotification;
