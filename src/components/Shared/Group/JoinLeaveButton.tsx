import isSameAddress from "@/helpers/isSameAddress";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import type { GroupFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import CancelGroupMembershipRequest from "./CancelGroupMembershipRequest";
import JoinWithRulesCheck from "./JoinWithRulesCheck";
import Leave from "./Leave";

interface JoinLeaveButtonProps {
  className?: string;
  hideJoinButton?: boolean;
  hideLeaveButton?: boolean;
  group: GroupFragment;
  /** One short word for rows; asking to be let in is "Join" there as well. */
  joinTitle?: string;
  outline?: boolean;
  small?: boolean;
}

const JoinLeaveButton = ({
  className,
  hideJoinButton = false,
  hideLeaveButton = false,
  group,
  joinTitle,
  outline = false,
  small = false
}: JoinLeaveButtonProps) => {
  const { currentAccount } = useAccountStore();
  const isOwner = isSameAddress(currentAccount?.address, group.owner);
  const isMember = Boolean(group.operations?.isMember);

  // A member who owns the community keeps the page's owner actions. An owner
  // who has not joined still needs the join control: ownership is not membership.
  if (isOwner && (isMember || group.operations?.isBanned)) {
    return null;
  }

  return (
    <div className="contents" onClick={stopEventPropagation}>
      {!hideJoinButton &&
        (group.operations?.isBanned ||
        group.operations?.isMember ||
        group.operations?.hasRequestedMembership ? null : (
          <JoinWithRulesCheck
            className={className}
            group={group}
            outline={outline}
            small={small}
            title={joinTitle}
          />
        ))}
      {!hideLeaveButton &&
        (group.operations?.isMember ? (
          <Leave className={className} group={group} small={small} />
        ) : group.operations?.hasRequestedMembership ? (
          <CancelGroupMembershipRequest group={group} small={small} />
        ) : null)}
    </div>
  );
};

export default JoinLeaveButton;
