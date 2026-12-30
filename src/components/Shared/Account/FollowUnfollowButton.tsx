import {
  BulkFollowStatusProvider,
  useIsFollowStatusProvided,
  useResolvedIsFollowedByMe
} from "@/context/BulkFollowStatusContext";
import cn from "@/helpers/cn";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { AccountLike } from "@/types/lensFragments";
import { hasFollowOperations } from "@/types/lensFragments";
import FollowWithRulesCheck from "./FollowWithRulesCheck";
import Unfollow from "./Unfollow";

/**
 * One follow-button height for the whole site: 36px on phones, 40px from the
 * small breakpoint up. The default Button sizes reach 44px, which made a row of
 * these buttons taller than the account text beside them.
 */
export const FOLLOW_BUTTON_HEIGHT_CLASS = "min-h-9 sm:min-h-10";

interface FollowUnfollowButtonProps {
  buttonClassName?: string;
  followingOutline?: boolean;
  followVariant?: "primary" | "secondary";
  hideFollowButton?: boolean;
  hideUnfollowButton?: boolean;
  account: AccountLike;
  small?: boolean;
  unfollowTitle?: string;
  useFullLabels?: boolean;
}

const FollowUnfollowButtonContent = ({
  buttonClassName = "",
  followingOutline = true,
  followVariant = "secondary",
  hideFollowButton = false,
  hideUnfollowButton = false,
  account,
  small = false,
  unfollowTitle,
  useFullLabels = false
}: FollowUnfollowButtonProps) => {
  const { t } = useLocale();
  const followingLabel = unfollowTitle ?? t("account.following");
  const isFollowedByMe = useResolvedIsFollowedByMe(
    account.address,
    hasFollowOperations(account)
      ? account.operations?.isFollowedByMe
      : undefined
  );

  return (
    <div className="contents" onClick={stopEventPropagation}>
      {!hideFollowButton &&
        (isFollowedByMe ? null : (
          <FollowWithRulesCheck
            account={account}
            buttonClassName={cn(FOLLOW_BUTTON_HEIGHT_CLASS, buttonClassName)}
            small={small}
            useFullLabels={useFullLabels}
            variant={followVariant}
          />
        ))}
      {!hideUnfollowButton &&
        (isFollowedByMe ? (
          <Unfollow
            account={account}
            buttonClassName={cn(FOLLOW_BUTTON_HEIGHT_CLASS, buttonClassName)}
            outline={followingOutline}
            small={small}
            title={followingLabel}
            useFullLabels={useFullLabels}
          />
        ) : null)}
    </div>
  );
};

const FollowUnfollowButton = ({
  account,
  ...rest
}: FollowUnfollowButtonProps) => {
  const { currentAccount } = useAccountStore();
  const isInList = useIsFollowStatusProvided();

  if (!hasFollowOperations(account)) {
    return null;
  }

  if (currentAccount?.address === account.address) {
    return null;
  }

  const button = <FollowUnfollowButtonContent account={account} {...rest} />;

  return isInList ? (
    button
  ) : (
    <BulkFollowStatusProvider accountAddresses={[account.address]}>
      {button}
    </BulkFollowStatusProvider>
  );
};

export default FollowUnfollowButton;
