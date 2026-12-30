import NotificationCommunity, {
  NotificationCommunityName
} from "@/components/Notification/NotificationCommunity";
import NotificationRow from "@/components/Notification/NotificationRow";
import NotificationSentence from "@/components/Notification/NotificationSentence";
import type { GroupMembershipRequestApprovedNotificationFragment } from "@/indexer/generated";

interface GroupMembershipRequestApprovedNotificationProps {
  notification: GroupMembershipRequestApprovedNotificationFragment;
}

const GroupMembershipRequestApprovedNotification = ({
  notification: { approvedAt, approvedBy, group }
}: GroupMembershipRequestApprovedNotificationProps) => (
  <NotificationRow
    avatar={<NotificationCommunity group={group} />}
    kind="membership"
    timestamp={approvedAt}
    title={
      <>
        <NotificationSentence
          accounts={[approvedBy]}
          one="notifications.approvedJoinRequest"
        />
        <NotificationCommunityName group={group} />
      </>
    }
  />
);

export default GroupMembershipRequestApprovedNotification;
