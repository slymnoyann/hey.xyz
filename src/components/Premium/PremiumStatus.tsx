import { memo } from "react";
import PremiumBadge from "@/components/Premium/PremiumBadge";
import { Caption } from "@/components/Shared/UI/Typography";
import type { PremiumTierValue } from "@/data/premium";
import { isActivePremiumTier, PREMIUM_TIER_KEYS } from "@/data/premium";
import cn from "@/helpers/cn";
import { formatLocalizedUnixDateTime } from "@/helpers/datetime/formatLocalizedDateTime";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

interface PremiumStatusProps {
  address: string;
  expiry: bigint;
  tier: PremiumTierValue;
  variant?: "compact" | "default";
}

const PremiumStatus = ({
  address,
  expiry,
  tier,
  variant = "default"
}: PremiumStatusProps) => {
  const { locale, t } = useLocale();
  const isCompact = variant === "compact";

  if (!isActivePremiumTier(tier)) {
    if (isCompact) {
      return <Caption>{t("premium.status.none")}</Caption>;
    }

    return (
      <div
        className={cn(
          "min-h-11 rounded-control px-4 py-3 text-sm text-text-secondary",
          SURFACE_INSET_CLASS
        )}
      >
        {t("premium.status.none")}
      </div>
    );
  }

  const tierKey = PREMIUM_TIER_KEYS[tier];
  const nameKey = `premium.tiers.${tierKey}` as TranslationKey;
  const expiryDate = formatLocalizedUnixDateTime(
    Number(expiry),
    "premiumExpiry",
    locale
  );

  if (isCompact) {
    return (
      <div className="flex min-w-0 items-end gap-1.5 text-xs">
        <PremiumBadge address={address} size="sm" />
        <span className="truncate font-medium text-text-primary">
          {t(nameKey)}
        </span>
        <span className="truncate text-text-secondary">
          · {t("premium.status.activeUntil").replace("{date}", expiryDate)}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex min-h-11 flex-wrap items-center gap-3 rounded-control px-4 py-3",
        SURFACE_INSET_CLASS
      )}
    >
      <PremiumBadge address={address} size="md" />
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-sm text-text-primary">
          {t(nameKey)}
        </div>
        <div className="text-sm text-text-secondary">
          {t("premium.status.activeUntil").replace("{date}", expiryDate)}
        </div>
      </div>
    </div>
  );
};

export default memo(PremiumStatus);
