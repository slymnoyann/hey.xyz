import { memo } from "react";
import {
  isActivePremiumTier,
  PREMIUM_TIER_BADGE_URLS,
  PREMIUM_TIER_KEYS,
  type PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import cn from "@/helpers/cn";
import { isPremiumSubscriptionActive } from "@/helpers/isPremiumSubscriptionActive";
import { useLocale } from "@/hooks/useLocale";
import usePremiumTier from "@/hooks/usePremiumTier";
import type { TranslationKey } from "@/i18n/createTranslator";

interface PremiumBadgeProps {
  address: string | undefined | null;
  className?: string;
  /** Reserve badge space while the first tier read is pending (profile CLS). */
  reserveSlot?: boolean;
  size?: "sm" | "md" | "lg";
}

// Slot size matches the painted seal so neighbors never sit under a larger img.
const inlineBadgeClassName = {
  lg: "inline-flex size-[1em] shrink-0 -translate-y-[0.2em] items-center justify-center self-end leading-none [&>img]:size-full",
  sm: "inline-flex size-[1.067em] shrink-0 -translate-y-[0.2em] items-center justify-center self-end leading-none [&>img]:size-full"
} as const;

const reserveSlotClassName = {
  lg: "inline-flex size-[1em] shrink-0 -translate-y-[0.2em] self-end",
  md: "inline-flex size-[1.067em] shrink-0 -translate-y-[0.2em] self-end",
  sm: "inline-flex size-[1.067em] shrink-0 -translate-y-[0.2em] self-end"
} as const;

interface PremiumSealIconProps {
  /** Omit when the tier name is already text next to the seal. */
  altText?: string;
  className?: string;
  tier: Exclude<PremiumTierValue, typeof PremiumTier.NONE>;
}

/** Hosted tier seal (basic.png / pro.png / ultra.png). Decorative by default. */
export const PremiumSealIcon = ({
  altText,
  className,
  tier
}: PremiumSealIconProps) => (
  <img
    alt={altText ?? ""}
    aria-hidden={altText ? undefined : true}
    className={cn("object-contain", className)}
    // Drawn with the name beside it. Decoded later, the seal came in a few
    // frames after the row, on every row and every page anew.
    decoding="sync"
    draggable={false}
    fetchPriority="low"
    height={24}
    loading="lazy"
    src={PREMIUM_TIER_BADGE_URLS[tier]}
    width={24}
  />
);

const PremiumBadge = ({
  address,
  className,
  reserveSlot = false,
  size = "md"
}: PremiumBadgeProps) => {
  const { t } = useLocale();
  const { expiry, hasData, isLoading, tier } = usePremiumTier(address);

  // Wait only for the first resolve. Never unmount during refetch/remount once
  // we know the subscription state (avoids badge flicker in virtualized feeds).
  if (isLoading && !hasData) {
    if (!reserveSlot) {
      return null;
    }

    return (
      <span aria-hidden className={cn(reserveSlotClassName[size], className)} />
    );
  }

  if (!isActivePremiumTier(tier) || !isPremiumSubscriptionActive(expiry)) {
    return null;
  }

  const tierKey = PREMIUM_TIER_KEYS[tier];
  const label = t(`premium.badge.${tierKey}` as TranslationKey);
  // The seal sits beside the display name, so it announces the tier alone
  // ("Ultra"), not a full product name that repeats the site.
  const sealLabel = t(`premium.tiers.${tierKey}` as TranslationKey);

  if (size === "sm" || size === "lg") {
    return (
      <span className={cn(inlineBadgeClassName[size], className)} title={label}>
        <PremiumSealIcon
          altText={sealLabel}
          className="block size-full"
          tier={tier}
        />
      </span>
    );
  }

  return (
    <PremiumSealIcon
      altText={sealLabel}
      className={cn(
        "block size-[1.067em] shrink-0 -translate-y-[0.2em] self-end",
        className
      )}
      tier={tier}
    />
  );
};

export default memo(PremiumBadge);
