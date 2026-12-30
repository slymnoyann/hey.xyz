import { memo, useMemo } from "react";
import { useNavigate } from "react-router";
import { PremiumSealIcon } from "@/components/Premium/PremiumBadge";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import { H5 } from "@/components/Shared/UI/Typography";
import {
  isActivePremiumTier,
  PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import { isPremiumSubscriptionActive } from "@/helpers/isPremiumSubscriptionActive";
import { useLocale } from "@/hooks/useLocale";
import usePremiumTier from "@/hooks/usePremiumTier";
import type { TranslationKey } from "@/i18n/createTranslator";
import { useAccountStore } from "@/store/persisted/useAccountStore";

type PremiumIntroVariant = "subscribe" | "upgradeEnterprise" | "upgradePro";

interface PremiumIntroContent {
  ctaKey: TranslationKey;
  descriptionKey: TranslationKey;
  sealTier: Exclude<PremiumTierValue, typeof PremiumTier.NONE>;
  titleKey: TranslationKey;
}

const SUBSCRIBE_CONTENT: PremiumIntroContent = {
  ctaKey: "sidebar.premium.learnMore",
  descriptionKey: "sidebar.premium.description",
  sealTier: PremiumTier.PRO,
  titleKey: "sidebar.premium.title"
};

const UPGRADE_PRO_CONTENT: PremiumIntroContent = {
  ctaKey: "sidebar.premium.upgradePro.cta",
  descriptionKey: "sidebar.premium.upgradePro.description",
  sealTier: PremiumTier.PRO,
  titleKey: "sidebar.premium.upgradePro.title"
};

const UPGRADE_ENTERPRISE_CONTENT: PremiumIntroContent = {
  ctaKey: "sidebar.premium.upgradeEnterprise.cta",
  descriptionKey: "sidebar.premium.upgradeEnterprise.description",
  sealTier: PremiumTier.ENTERPRISE,
  titleKey: "sidebar.premium.upgradeEnterprise.title"
};

const SIDEBAR_PREMIUM_TIER_STALE_MS = 5 * 60_000;

const PremiumIntroCardShimmer = () => {
  return (
    <Card aria-busy className="min-w-0 shrink-0 space-y-3 p-5">
      <div className="flex min-w-0 items-center gap-2">
        <Skeleton className="size-6 shrink-0 rounded-full" />
        <Skeleton className="h-5 w-2/3 rounded-control" />
      </div>
      <Skeleton className="h-4 w-full rounded-control" />
      <Skeleton className="h-4 w-11/12 rounded-control" />
      <Skeleton className="h-11 min-h-11 w-full rounded-control" />
    </Card>
  );
};

const resolvePremiumIntroVariant = (
  tier: number,
  expiry: bigint,
  isLoading: boolean
): PremiumIntroVariant | null => {
  if (isLoading) {
    return null;
  }

  if (!isPremiumSubscriptionActive(expiry) || tier === PremiumTier.NONE) {
    return "subscribe";
  }

  if (!isActivePremiumTier(tier)) {
    return "subscribe";
  }

  if (tier === PremiumTier.ENTERPRISE) {
    return null;
  }

  if (tier === PremiumTier.BASIC) {
    return "upgradePro";
  }

  if (tier === PremiumTier.PRO) {
    return "upgradeEnterprise";
  }

  return null;
};

const PremiumIntroCard = () => {
  const { t } = useLocale();
  const navigate = useNavigate();
  const { currentAccount } = useAccountStore();
  const { expiry, isLoading, tier } = usePremiumTier(currentAccount?.address, {
    staleTime: SIDEBAR_PREMIUM_TIER_STALE_MS
  });

  const variant = resolvePremiumIntroVariant(tier, expiry, isLoading);

  const content = useMemo(() => {
    if (variant === "upgradePro") {
      return UPGRADE_PRO_CONTENT;
    }

    if (variant === "upgradeEnterprise") {
      return UPGRADE_ENTERPRISE_CONTENT;
    }

    return SUBSCRIBE_CONTENT;
  }, [variant]);

  const handleActionClick = () => {
    void navigate("/premium");
  };

  if (isLoading && currentAccount?.address) {
    return <PremiumIntroCardShimmer />;
  }

  if (!variant) {
    return null;
  }

  return (
    <Card className="min-w-0 shrink-0 space-y-3 p-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <PremiumSealIcon
          className="size-icon-xl shrink-0"
          tier={content.sealTier}
        />
        <H5 className="min-w-0 text-base leading-snug">
          {t(content.titleKey)}
        </H5>
      </div>

      <p className="text-pretty break-words text-sm text-text-secondary leading-relaxed">
        {t(content.descriptionKey)}
      </p>

      <Button
        aria-label={t(content.ctaKey)}
        className="w-full whitespace-normal"
        onClick={handleActionClick}
        size="sm"
      >
        {t(content.ctaKey)}
      </Button>
    </Card>
  );
};

export default memo(PremiumIntroCard);
