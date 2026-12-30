import NotificationCommunity, {
  NotificationCommunityName
} from "@/components/Notification/NotificationCommunity";
import NotificationRow from "@/components/Notification/NotificationRow";
import NotificationSentence from "@/components/Notification/NotificationSentence";
import type { GroupMembershipRequestRejectedNotificationFragment } from "@/indexer/generated";

interface GroupMembershipRequestRejectedNotificationProps {
  notification: GroupMembershipRequestRejectedNotificationFragment;
}

const GroupMembershipRequestRejectedNotification = ({
  notification: { group, rejectedAt, rejectedBy }
}: GroupMembershipRequestRejectedNotificationProps) => (
  <NotificationRow
    avatar={<NotificationCommunity group={group} />}
    kind="refusal"
    timestamp={rejectedAt}
    title={
      <>
        <NotificationSentence
          accounts={[rejectedBy]}
          one="notifications.rejectedJoinRequest"
        />
        <NotificationCommunityName group={group} />
      </>
    }
  />
);

export default GroupMembershipRequestRejectedNotification;
