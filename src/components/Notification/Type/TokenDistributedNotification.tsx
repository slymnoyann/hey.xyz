import NotificationRow from "@/components/Notification/NotificationRow";
import { formatPayableAmountLabel } from "@/helpers/formatPayableAmountLabel";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import getTokenImage from "@/helpers/getTokenImage";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { TokenDistributedNotificationFragment } from "@/indexer/generated";

interface TokenDistributedNotificationProps {
  notification: TokenDistributedNotificationFragment;
}

const TokenDistributedNotification = ({
  notification
}: TokenDistributedNotificationProps) => {
  const { t } = useLocale();
  const amount = formatPayableAmountLabel(notification.amount);

  if (!amount) {
    return null;
  }

  return (
    <NotificationRow
      avatar={
        <img
          alt=""
          className="size-8 rounded-full"
          height={32}
          src={getTokenImage(amount.symbol)}
          width={32}
        />
      }
      kind="tip"
      timestamp={getNotificationTimestamp(notification)}
      title={
        <span className="font-bold text-text-primary">
          {formatTranslation(t("notifications.tokenReceived"), amount)}
        </span>
      }
    />
  );
};

export default TokenDistributedNotification;
