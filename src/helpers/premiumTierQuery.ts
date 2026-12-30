export const DEFAULT_PREMIUM_TIER_STALE_MS = 60_000;

export interface PremiumTierQueryData {
  expiry: bigint;
  tier: number;
}

export const normalizePremiumTierAddress = (address: string): string =>
  address.toLowerCase();

export const premiumTierQueryKey = (address: string) =>
  ["premiumTier", normalizePremiumTierAddress(address)] as const;
