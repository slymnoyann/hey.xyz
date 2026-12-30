export const PremiumTier = {
  BASIC: 1,
  ENTERPRISE: 3,
  NONE: 0,
  PRO: 2
} as const;

export type PremiumTierValue = (typeof PremiumTier)[keyof typeof PremiumTier];

export const PREMIUM_TIER_COLORS: Record<
  Exclude<PremiumTierValue, typeof PremiumTier.NONE>,
  string
> = {
  [PremiumTier.BASIC]: "#fa728c",
  [PremiumTier.PRO]: "#FB3A5D",
  [PremiumTier.ENTERPRISE]: "#e9c922"
};

export const PREMIUM_TIER_KEYS = {
  [PremiumTier.BASIC]: "basic",
  [PremiumTier.PRO]: "pro",
  [PremiumTier.ENTERPRISE]: "enterprise"
} as const;

/** Hosted seal assets (Basic / Pro / Ultra). */
export const PREMIUM_TIER_BADGE_URLS: Record<
  Exclude<PremiumTierValue, typeof PremiumTier.NONE>,
  string
> = {
  [PremiumTier.BASIC]: "https://static.hey.xyz/basic.png",
  [PremiumTier.PRO]: "https://static.hey.xyz/pro.png",
  [PremiumTier.ENTERPRISE]: "https://static.hey.xyz/ultra.png"
};

export const isActivePremiumTier = (
  tier: number
): tier is Exclude<PremiumTierValue, typeof PremiumTier.NONE> =>
  tier === PremiumTier.BASIC ||
  tier === PremiumTier.PRO ||
  tier === PremiumTier.ENTERPRISE;
