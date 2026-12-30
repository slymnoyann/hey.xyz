import { useState } from "react";
import SwappingText from "@/components/Shared/Transitions/SwappingText";
import Button from "@/components/Shared/UI/Button";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import { useUnfollowAlertStore } from "@/store/non-persisted/alert/useUnfollowAlertStore";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { FollowableAccount } from "@/types/lensFragments";
import { FOLLOW_BUTTON_SHAPE_CLASS } from "./followButtonShape";

interface UnfollowProps {
  buttonClassName: string;
  account: FollowableAccount;
  outline?: boolean;
  small: boolean;
  title: string;
  /** @deprecated Full labels are always used. */
  useFullLabels?: boolean;
}

interface UnfollowButtonShellProps {
  buttonClassName: string;
  disabled?: boolean;
  onClick?: () => void;
  outline: boolean;
  showUnfollowLabel: boolean;
  small: boolean;
  title: string;
  unfollowLabel: string;
  onHideUnfollowLabel: () => void;
  onShowUnfollowLabel: () => void;
}

const UnfollowButtonShell = ({
  buttonClassName,
  disabled = false,
  onClick,
  outline,
  showUnfollowLabel,
  small,
  title,
  unfollowLabel,
  onHideUnfollowLabel,
  onShowUnfollowLabel
}: UnfollowButtonShellProps) => (
  <Button
    aria-label={showUnfollowLabel ? unfollowLabel : title}
    className={cn(
      FOLLOW_BUTTON_SHAPE_CLASS,
      buttonClassName,
      "transition-[background-color,border-color,color] duration-150",
      showUnfollowLabel &&
        (outline
          ? "border-danger-300 bg-danger-50 text-danger-600 hover:border-danger-400 hover:bg-danger-200 hover:text-danger-700 active:bg-danger-200 dark:border-danger-800 dark:bg-danger-900/70 dark:text-danger-400 dark:hover:border-danger-700 dark:hover:bg-danger-900 dark:hover:text-danger-300"
          : "border-danger-600 bg-danger-600 text-white hover:border-danger-700 hover:bg-danger-700 hover:text-white active:bg-danger-700 dark:border-danger-700 dark:bg-danger-700 dark:text-white dark:hover:border-danger-600 dark:hover:bg-danger-600 dark:hover:text-white")
    )}
    disabled={disabled}
    onBlur={onHideUnfollowLabel}
    onClick={onClick}
    onFocus={onShowUnfollowLabel}
    onMouseEnter={onShowUnfollowLabel}
    onMouseLeave={onHideUnfollowLabel}
    outline={outline}
    size={small ? "sm" : "md"}
  >
    <SwappingText value={showUnfollowLabel ? unfollowLabel : title} />
  </Button>
);

const UnfollowAuthenticated = ({
  buttonClassName,
  account,
  outline = true,
  small,
  title
}: UnfollowProps) => {
  const { t } = useLocale();
  const [showUnfollowLabel, setShowUnfollowLabel] = useState(false);
  const { setShowUnfollowAlert } = useUnfollowAlertStore();
  const unfollowLabel = t("account.unfollow");

  const handleOpenUnfollowAlert = () => {
    umami.track("open_unfollow");
    setShowUnfollowAlert(true, account);
  };

  return (
    <UnfollowButtonShell
      buttonClassName={buttonClassName}
      onClick={handleOpenUnfollowAlert}
      onHideUnfollowLabel={() => setShowUnfollowLabel(false)}
      onShowUnfollowLabel={() => setShowUnfollowLabel(true)}
      outline={outline}
      showUnfollowLabel={showUnfollowLabel}
      small={small}
      title={title}
      unfollowLabel={unfollowLabel}
    />
  );
};

const Unfollow = (props: UnfollowProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const [showUnfollowLabel, setShowUnfollowLabel] = useState(false);
  const unfollowLabel = t("account.unfollow");
  const outline = props.outline ?? true;

  if (!currentAccount) {
    return (
      <UnfollowButtonShell
        buttonClassName={props.buttonClassName}
        onClick={() => setShowAuthModal(true, "login")}
        onHideUnfollowLabel={() => setShowUnfollowLabel(false)}
        onShowUnfollowLabel={() => setShowUnfollowLabel(true)}
        outline={outline}
        showUnfollowLabel={showUnfollowLabel}
        small={props.small}
        title={props.title}
        unfollowLabel={unfollowLabel}
      />
    );
  }

  // Only opens a dialog; that loads the wallet library itself (Web3Gate).
  return <UnfollowAuthenticated {...props} />;
};

export default Unfollow;
