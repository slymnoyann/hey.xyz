import FollowUnfollowButton from "@/components/Shared/Account/FollowUnfollowButton";
import cn from "@/helpers/cn";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useAccountRowContext } from "./context";

interface FollowActionsProps {
  /**
   * Smaller label and padding for narrow cards. In the 280px sidebar card the
   * regular button took 93px and left the name ~89px ("AnbuMeK…").
   */
  compact?: boolean;
  hideFollowButton?: boolean;
  hideFollowWhenMissingRules?: boolean;
  hideUnfollowButton?: boolean;
  hideWhenSelf?: boolean;
  viewerAddress?: string | null;
}

const FollowActions = ({
  compact = false,
  hideFollowButton: hideFollowButtonProp,
  hideFollowWhenMissingRules = false,
  hideUnfollowButton: hideUnfollowButtonProp,
  hideWhenSelf = false,
  viewerAddress
}: FollowActionsProps) => {
  const { account } = useAccountRowContext();
  const { currentAccount } = useAccountStore();
  const resolvedViewer = viewerAddress ?? currentAccount?.address;
  const isSelf = resolvedViewer === account.address;

  const hasFollowRules = "rules" in account && Boolean(account.rules);

  const hideFollowButton =
    hideFollowButtonProp ??
    ((hideWhenSelf && isSelf) ||
      (hideFollowWhenMissingRules && !hasFollowRules));
  const hideUnfollowButton = hideUnfollowButtonProp ?? (hideWhenSelf && isSelf);

  return (
    <FollowUnfollowButton
      account={account}
      // One line, never capped: a wrapped label turned the pill into a tall
      // blob. The account name beside it truncates instead.
      buttonClassName={cn(compact && "px-2.5 text-xs sm:px-2.5")}
      hideFollowButton={Boolean(hideFollowButton)}
      hideUnfollowButton={Boolean(hideUnfollowButton)}
      small
    />
  );
};

export default FollowActions;
