import NotificationOwnPost from "@/components/Notification/NotificationOwnPost";
import NotificationPicture from "@/components/Notification/NotificationPicture";
import NotificationRow from "@/components/Notification/NotificationRow";
import NotificationSentence from "@/components/Notification/NotificationSentence";
import { formatPayableAmountLabel } from "@/helpers/formatPayableAmountLabel";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import { uniqueAccounts } from "@/helpers/notifications/uniqueAccounts";
import { isPollVoteExecutedAction } from "@/helpers/pollActionDetect";
import type { PostActionExecutedNotificationFragment } from "@/indexer/generated";

interface PostActionExecutedNotificationProps {
  notification: PostActionExecutedNotificationFragment;
}

const PostActionExecutedNotification = ({
  notification
}: PostActionExecutedNotificationProps) => {
  const { actions, post } = notification;
  const about = {
    aside: <NotificationPicture post={post} />,
    preview: <NotificationOwnPost post={post} />,
    timestamp: getNotificationTimestamp(notification)
  };
  const voters = uniqueAccounts(
    actions
      .filter(isPollVoteExecutedAction)
      .flatMap((action) => ("executedBy" in action ? [action.executedBy] : []))
  );

  if (voters.length > 0) {
    return (
      <NotificationRow
        {...about}
        accounts={voters}
        kind="vote"
        title={
          <NotificationSentence
            accounts={voters}
            many="notifications.votedInYourPollMany"
            one="notifications.votedInYourPoll"
          />
        }
      />
    );
  }

  const [action] = actions;

  if (action?.__typename === "SimpleCollectPostActionExecuted") {
    const collectors = uniqueAccounts(
      actions.flatMap((item) =>
        item.__typename === "SimpleCollectPostActionExecuted"
          ? [item.executedBy]
          : []
      )
    );

    return (
      <NotificationRow
        {...about}
        accounts={collectors}
        kind="collect"
        title={
          <NotificationSentence
            accounts={collectors}
            many="notifications.collectedYourMany"
            one="notifications.collectedYour"
          />
        }
      />
    );
  }

  if (action?.__typename !== "TippingPostActionExecuted") {
    return null;
  }

  const accounts = [action.executedBy];
  const tip = formatPayableAmountLabel(action.tipAmount);

  return (
    <NotificationRow
      {...about}
      accounts={accounts}
      kind="tip"
      title={
        <NotificationSentence
          accounts={accounts}
          one={
            tip
              ? "notifications.tippedYourWithAmount"
              : "notifications.tippedYour"
          }
          values={tip ?? undefined}
        />
      }
    />
  );
};

export default PostActionExecutedNotification;
