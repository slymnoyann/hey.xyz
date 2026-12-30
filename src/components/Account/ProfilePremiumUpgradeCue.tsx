import { CheckBadgeIcon, GiftIcon } from "@heroicons/react/24/outline";
import { memo, useCallback, useEffect } from "react";
import { useNavigate } from "react-router";
import { preloadWeb3Provider } from "@/components/Common/Providers/DeferredWeb3Provider";
import { isActivePremiumTier, PremiumTier } from "@/data/premium";
import { hapticSelection } from "@/helpers/haptics";
import { isPremiumSubscriptionActive } from "@/helpers/isPremiumSubscriptionActive";
import { prefetchPremiumTiers } from "@/helpers/prefetchPremiumTiers";
import { profileActionMenuClassName } from "@/helpers/profileActionStyles";
import { useLocale } from "@/hooks/useLocale";
import usePremiumTier from "@/hooks/usePremiumTier";
import type { AccountFragment } from "@/indexer/generated";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useGiftPremiumModalStore } from "@/store/non-persisted/modal/useGiftPremiumModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface ProfilePremiumUpgradeCueProps {
  account: AccountFragment;
  enabled?: boolean;
}

const ProfilePremiumUpgradeCue = ({
  account,
  enabled = true
}: ProfilePremiumUpgradeCueProps) => {
  const { t } = useLocale();
  const navigate = useNavigate();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const { setShowGiftPremiumModal } = useGiftPremiumModalStore();
  const { expiry, hasData, isLoading, tier } = usePremiumTier(
    enabled ? account.address : undefined
  );
  const isOwnProfile =
    Boolean(currentAccount?.address) &&
    currentAccount?.address === account.address;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    prefetchPremiumTiers([account.address]);
  }, [account.address, enabled]);

  const handleClick = useCallback(() => {
    hapticSelection();

    if (isOwnProfile) {
      umami.track("profile_premium_upgrade_cue", { variant: "self" });
      void navigate("/premium");
      return;
    }

    if (!currentAccount) {
      umami.track("profile_premium_upgrade_cue", { variant: "gift_login" });
      setShowAuthModal(true, "login");
      return;
    }

    umami.track("profile_premium_upgrade_cue", { variant: "gift" });
    void preloadWeb3Provider();
    setShowGiftPremiumModal(true, account, PremiumTier.ENTERPRISE);
  }, [
    account,
    currentAccount,
    isOwnProfile,
    navigate,
    setShowAuthModal,
    setShowGiftPremiumModal
  ]);

  if (isLoading && !hasData) {
    return null;
  }

  const isActiveUltra =
    isActivePremiumTier(tier) &&
    isPremiumSubscriptionActive(expiry) &&
    tier === PremiumTier.ENTERPRISE;

  if (isActiveUltra) {
    return null;
  }

  const label = isOwnProfile
    ? t("account.premiumUpgrade")
    : t("account.sendGiftUltra");
  const CueIcon = isOwnProfile ? CheckBadgeIcon : GiftIcon;

  return (
    <button
      aria-label={label}
      className={profileActionMenuClassName}
      onClick={handleClick}
      type="button"
    >
      <CueIcon aria-hidden className="size-icon-lg shrink-0" />
    </button>
  );
};

export default memo(ProfilePremiumUpgradeCue);
