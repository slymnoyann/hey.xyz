import NotificationRow from "@/components/Notification/NotificationRow";
import NotificationSentence from "@/components/Notification/NotificationSentence";
import { formatPayableAmountLabel } from "@/helpers/formatPayableAmountLabel";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import type { AccountActionExecutedNotificationFragment } from "@/indexer/generated";

interface AccountActionExecutedNotificationProps {
  notification: AccountActionExecutedNotificationFragment;
}

const AccountActionExecutedNotification = ({
  notification
}: AccountActionExecutedNotificationProps) => {
  const [action] = notification.actions;

  if (action?.__typename !== "TippingAccountActionExecuted") {
    return null;
  }

  const accounts = [action.executedBy];
  const tip = formatPayableAmountLabel(action.tipAmount);

  return (
    <NotificationRow
      accounts={accounts}
      kind="tip"
      timestamp={getNotificationTimestamp(notification)}
      title={
        <NotificationSentence
          accounts={accounts}
          one={
            tip
              ? "notifications.tippedYouWithAmount"
              : "notifications.tippedYou"
          }
          values={tip ?? undefined}
        />
      }
    />
  );
};

export default AccountActionExecutedNotification;
