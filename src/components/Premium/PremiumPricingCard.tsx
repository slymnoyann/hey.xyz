import { CheckIcon } from "@heroicons/react/24/outline";
import { memo } from "react";
import { PremiumSealIcon } from "@/components/Premium/PremiumBadge";
import type { PremiumCheckoutAction } from "@/components/Premium/PremiumCheckoutModal";
import Button from "@/components/Shared/UI/Button";
import { Caption } from "@/components/Shared/UI/Typography";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import {
  isActivePremiumTier,
  PREMIUM_TIER_COLORS,
  PREMIUM_TIER_KEYS,
  PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import cn from "@/helpers/cn";
import { parseNativeTokenAmountFromWei } from "@/helpers/formatNativeTokenAmountLabel";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { isPremiumSubscriptionActive } from "@/helpers/isPremiumSubscriptionActive";
import { buildPremiumTierHighlights } from "@/helpers/premiumTierFeatureLabels";
import {
  SURFACE_RAISED_CLASS,
  SURFACE_WELL_CLASS
} from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { Locale } from "@/i18n/types";

interface PremiumPricingCardProps {
  currentTier: PremiumTierValue;
  expiryUnix: bigint;
  /**
   * A visitor who has not signed up yet: same plan, same price, same feature
   * list, but the button promises the plan instead of buying it.
   */
  guest?: boolean;
  isFeatured?: boolean;
  isSubmitting: boolean;
  listPriceWei: bigint;
  onSelect: (tier: PremiumTierValue, action: PremiumCheckoutAction) => void;
  previewName?: string;
  tier: Exclude<PremiumTierValue, typeof PremiumTier.NONE>;
  upgradePriceWei?: bigint | null;
}

const formatPremiumCardAmount = (wei: bigint, locale: Locale): string =>
  formatLocaleNumber(
    parseNativeTokenAmountFromWei(wei),
    { maximumFractionDigits: 2, minimumFractionDigits: 2 },
    locale
  );

const PremiumPricingCard = ({
  currentTier,
  expiryUnix,
  guest = false,
  isFeatured = false,
  isSubmitting,
  listPriceWei,
  onSelect,
  previewName,
  tier,
  upgradePriceWei = null
}: PremiumPricingCardProps) => {
  const { locale, t } = useLocale();
  const tierKey = PREMIUM_TIER_KEYS[tier];
  const nameKey = `premium.tiers.${tierKey}` as TranslationKey;
  const color = PREMIUM_TIER_COLORS[tier];

  const isCurrent =
    currentTier === tier && isPremiumSubscriptionActive(expiryUnix);
  const isUpgrade =
    isPremiumSubscriptionActive(expiryUnix) &&
    isActivePremiumTier(currentTier) &&
    tier > currentTier;
  const isRenew =
    currentTier === tier && isPremiumSubscriptionActive(expiryUnix);
  const isLowerTierBlocked =
    isPremiumSubscriptionActive(expiryUnix) &&
    isActivePremiumTier(currentTier) &&
    tier < currentTier;
  const isDisabled = isSubmitting || isLowerTierBlocked;
  const showFeaturedTreatment = isFeatured && !isLowerTierBlocked;
  const isProTier = tier === PremiumTier.PRO && !isLowerTierBlocked;
  // Reserve the bright brand-red CTA for the featured (Ultra) plan so an active
  // Basic member does not see three competing red buttons across the grid.
  const usePrimaryCta = showFeaturedTreatment;
  const useSecondaryCta = !usePrimaryCta && !isLowerTierBlocked && isProTier;

  let actionKey: TranslationKey = "premium.subscribe";
  let actionLabelKey: TranslationKey = "premium.subscribe";
  let checkoutAction: PremiumCheckoutAction = "subscribe";
  if (isLowerTierBlocked) {
    actionLabelKey = "premium.lowerTierUnavailable";
  } else if (isRenew) {
    actionKey = "premium.renew";
    actionLabelKey = "premium.renew";
    checkoutAction = "renew";
  } else if (isUpgrade) {
    actionKey = "premium.upgrade";
    actionLabelKey = "premium.upgradeButton";
    checkoutAction = "upgrade";
  }

  const actionLabel = guest
    ? t("premium.guestCta").replace("{tier}", t(nameKey))
    : t(actionLabelKey).replace("{tier}", t(nameKey));

  const features = buildPremiumTierHighlights(t, tier);
  const tierName = t(nameKey);
  const listPriceLabel = formatPremiumCardAmount(listPriceWei, locale);
  const showUpgradePrice = isUpgrade && !isLowerTierBlocked;
  const upgradePriceLabel =
    upgradePriceWei !== null && upgradePriceWei !== undefined
      ? formatPremiumCardAmount(upgradePriceWei, locale)
      : null;
  const primaryAmountLabel = showUpgradePrice
    ? (upgradePriceLabel ?? "…")
    : listPriceLabel;
  const primaryPeriodLabel = showUpgradePrice
    ? t("premium.upgradeDueToday")
    : t("premium.perYear");

  return (
    <div
      aria-disabled={isLowerTierBlocked}
      className={cn(
        "relative flex h-full min-w-0 flex-1 flex-col rounded-control border p-4 sm:p-5",
        showFeaturedTreatment
          ? "border-warning-400/60 shadow-elevated ring-1 ring-warning-400/30 dark:border-warning-400/40"
          : "shadow-card",
        isCurrent
          ? "border-brand-500/40 bg-brand-500/[0.04] dark:border-brand-400/30"
          : isLowerTierBlocked
            ? "border-border-default bg-surface-inset opacity-70"
            : cn(
                !showFeaturedTreatment &&
                  (isProTier
                    ? "border-border-strong"
                    : "border-border-default"),
                SURFACE_RAISED_CLASS
              )
      )}
    >
      {isLowerTierBlocked ? null : (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-control"
        >
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(120% 70% at 100% 0%, ${color}14, transparent 55%)`
            }}
          />
          <PremiumSealIcon
            className="absolute -top-5 -right-5 size-24 rotate-12 opacity-[0.08]"
            tier={tier}
          />
        </div>
      )}
      {showFeaturedTreatment ? (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-warning-800 px-3 py-1 font-semibold text-white text-xs">
          {t("premium.mostPopular")}
        </span>
      ) : null}
      <div className="mb-3 flex items-center gap-2">
        <PremiumSealIcon
          className={cn(
            "size-icon-xl shrink-0",
            isLowerTierBlocked && "opacity-60"
          )}
          tier={tier}
        />
        <h3
          className={cn(
            "font-semibold text-lg text-text-primary",
            isLowerTierBlocked && "text-text-secondary"
          )}
        >
          {tierName}
        </h3>
      </div>
      <div
        className={cn(
          "mb-4 space-y-1.5",
          !guest && "min-[1108px]:min-h-[4.75rem]"
        )}
      >
        {showUpgradePrice ? (
          <>
            <div className="flex flex-nowrap items-baseline gap-x-1.5 whitespace-nowrap">
              <span
                className={cn(
                  "shrink-0 font-bold text-3xl text-text-primary tabular-nums leading-none tracking-tight",
                  isLowerTierBlocked && "text-text-secondary"
                )}
              >
                {primaryAmountLabel}
              </span>
              <span className="shrink-0 font-medium text-sm text-text-secondary leading-none">
                {NATIVE_TOKEN_SYMBOL}
              </span>
            </div>
            <p className="font-medium text-sm text-text-secondary leading-snug">
              {primaryPeriodLabel}
            </p>
            {upgradePriceLabel !== null ? (
              <Caption className="tabular-nums">
                {formatTranslation(t("premium.upgradeListPrice"), {
                  amount: listPriceLabel,
                  period: t("premium.perYear"),
                  symbol: NATIVE_TOKEN_SYMBOL
                })}
              </Caption>
            ) : null}
          </>
        ) : (
          <div className="flex flex-nowrap items-baseline gap-x-1.5 whitespace-nowrap">
            <span
              className={cn(
                "shrink-0 font-bold text-3xl text-text-primary tabular-nums leading-none tracking-tight",
                isLowerTierBlocked && "text-text-secondary"
              )}
            >
              {primaryAmountLabel}
            </span>
            <span className="shrink-0 font-medium text-sm text-text-secondary leading-none">
              {NATIVE_TOKEN_SYMBOL} · {primaryPeriodLabel}
            </span>
          </div>
        )}
      </div>
      {previewName && !isLowerTierBlocked ? (
        <div
          className={cn(
            SURFACE_WELL_CLASS,
            "mb-4 flex min-h-11 min-w-0 items-center gap-x-1.5 px-3 py-2"
          )}
          title={t("premium.badgePreviewLabel")}
        >
          <span className="truncate font-semibold text-sm text-text-primary">
            {previewName}
          </span>
          <PremiumSealIcon className="size-icon-md shrink-0" tier={tier} />
        </div>
      ) : null}
      <div className="flex-1">
        <ul className="flex flex-col gap-2">
          {features.map((feature, index) => (
            <li className="flex gap-2" key={`${tierKey}-${index}`}>
              <CheckIcon
                aria-hidden
                className={cn(
                  "mt-0.5 size-icon-sm shrink-0",
                  isLowerTierBlocked && "opacity-60"
                )}
                style={{ color }}
              />
              <span
                className={cn(
                  "text-pretty text-sm text-text-secondary leading-snug",
                  isLowerTierBlocked && "text-text-secondary"
                )}
              >
                {feature}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {isLowerTierBlocked ? (
        <Caption className="mt-4 text-pretty leading-relaxed">
          {t("premium.lowerTierUnavailableHint")}
        </Caption>
      ) : null}
      <Button
        aria-label={
          isLowerTierBlocked
            ? t("premium.lowerTierUnavailableHint")
            : guest
              ? actionLabel
              : t(actionKey).replace("{tier}", tierName)
        }
        className={cn(
          "mt-5 min-h-11 w-full whitespace-nowrap",
          isLowerTierBlocked && "mt-3"
        )}
        disabled={isDisabled}
        loading={isSubmitting}
        onClick={() => {
          if (isLowerTierBlocked) {
            return;
          }
          onSelect(tier, checkoutAction);
        }}
        outline={!usePrimaryCta && !useSecondaryCta}
        size="lg"
        type="button"
        variant={useSecondaryCta ? "secondary" : "primary"}
      >
        {isLowerTierBlocked ? t("premium.lowerTierUnavailable") : actionLabel}
      </Button>
    </div>
  );
};

export default memo(PremiumPricingCard);
