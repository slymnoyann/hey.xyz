import type { Address, Hex, PublicClient } from "viem";
import { encodeFunctionData } from "viem";
import {
  isActivePremiumTier,
  PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import { isPremiumSubscriptionActive } from "@/helpers/isPremiumSubscriptionActive";
import {
  PREMIUM_CONTRACT_ADDRESS,
  PREMIUM_SUBSCRIPTION_ABI,
  PREMIUM_SUBSCRIPTION_READ_ABI,
  PREMIUM_SUBSCRIPTION_WRITE_ABI
} from "@/helpers/premiumSubscriptionAbi";

export { isPremiumSubscriptionActive };
export {
  PREMIUM_CONTRACT_ADDRESS,
  PREMIUM_SUBSCRIPTION_ABI,
  PREMIUM_SUBSCRIPTION_READ_ABI,
  PREMIUM_SUBSCRIPTION_WRITE_ABI
};

// Literal wei — avoid top-level parseEther (pulls viem write graph onto feed).
export const DEFAULT_PREMIUM_PRICES_WEI = {
  basic: 1_990_000_000_000_000_000n,
  enterprise: 14_990_000_000_000_000_000n,
  pro: 4_990_000_000_000_000_000n
} as const;

export const encodePremiumSubscribe = (tier: PremiumTierValue): Hex =>
  encodeFunctionData({
    abi: PREMIUM_SUBSCRIPTION_WRITE_ABI,
    args: [tier],
    functionName: "subscribe"
  });

export const encodePremiumUpgrade = (tier: PremiumTierValue): Hex =>
  encodeFunctionData({
    abi: PREMIUM_SUBSCRIPTION_WRITE_ABI,
    args: [tier],
    functionName: "upgradeTier"
  });

export const encodePremiumGift = (
  recipient: Address,
  tier: PremiumTierValue
): Hex =>
  encodeFunctionData({
    abi: PREMIUM_SUBSCRIPTION_WRITE_ABI,
    args: [recipient, tier],
    functionName: "giftSubscription"
  });

export const getPremiumPriceWeiForTier = (
  tier: PremiumTierValue,
  prices?: { basic: bigint; pro: bigint; enterprise: bigint }
): bigint => {
  if (tier === PremiumTier.BASIC) {
    return prices?.basic ?? DEFAULT_PREMIUM_PRICES_WEI.basic;
  }
  if (tier === PremiumTier.PRO) {
    return prices?.pro ?? DEFAULT_PREMIUM_PRICES_WEI.pro;
  }
  if (tier === PremiumTier.ENTERPRISE) {
    return prices?.enterprise ?? DEFAULT_PREMIUM_PRICES_WEI.enterprise;
  }
  return 0n;
};

/** Covers pro-rata quote drift between eth_call and the mined block (excess is refunded). */
const PREMIUM_UPGRADE_PAYMENT_BUFFER_WEI = 10_000_000_000_000_000n;

export const applyPremiumUpgradePaymentBuffer = (quoteWei: bigint): bigint =>
  quoteWei + PREMIUM_UPGRADE_PAYMENT_BUFFER_WEI;

export const PREMIUM_INSUFFICIENT_PAYMENT_SELECTOR = "0xb99e2ab7" as const;

export const PREMIUM_NO_ACTIVE_SUBSCRIPTION_SELECTOR = "0x5eb24725" as const;

export const readPremiumSubscriptionExpiry = async (
  client: PublicClient,
  user: Address
): Promise<bigint> =>
  client.readContract({
    abi: PREMIUM_SUBSCRIPTION_READ_ABI,
    address: PREMIUM_CONTRACT_ADDRESS,
    args: [user],
    functionName: "expiryOf"
  });

export const readPremiumUpgradeQuoteWei = async (
  client: PublicClient,
  user: Address,
  targetTier: PremiumTierValue
): Promise<bigint> =>
  client.readContract({
    abi: PREMIUM_SUBSCRIPTION_READ_ABI,
    address: PREMIUM_CONTRACT_ADDRESS,
    args: [user, targetTier],
    functionName: "upgradeQuote"
  });

const canUpgradeToTier = (
  currentTier: PremiumTierValue,
  targetTier: PremiumTierValue,
  expiryUnix: bigint
): boolean =>
  isPremiumSubscriptionActive(expiryUnix) &&
  currentTier !== PremiumTier.NONE &&
  targetTier > currentTier &&
  targetTier !== PremiumTier.NONE;

export const shouldUseUpgradeForTier = (
  currentTier: PremiumTierValue,
  targetTier: PremiumTierValue,
  expiryUnix: bigint
): boolean => canUpgradeToTier(currentTier, targetTier, expiryUnix);

export const PREMIUM_GIFT_TIER_OPTIONS = [
  PremiumTier.BASIC,
  PremiumTier.PRO,
  PremiumTier.ENTERPRISE
] as const;

type PremiumGiftTierOption = (typeof PREMIUM_GIFT_TIER_OPTIONS)[number];

export type PremiumGiftTierAction = "subscribe" | "renew" | "upgrade";

const isEligiblePremiumGiftTier = (
  recipientTier: PremiumTierValue,
  giftTier: PremiumTierValue
): giftTier is PremiumGiftTierOption => {
  if (giftTier === PremiumTier.NONE) {
    return false;
  }
  if (!isActivePremiumTier(recipientTier)) {
    return true;
  }
  return giftTier >= recipientTier;
};

export const getEligiblePremiumGiftTiers = (
  recipientTier: PremiumTierValue
): PremiumGiftTierOption[] =>
  PREMIUM_GIFT_TIER_OPTIONS.filter((tier) =>
    isEligiblePremiumGiftTier(recipientTier, tier)
  );

export const resolvePremiumGiftTierAction = (
  recipientTier: PremiumTierValue,
  recipientExpiryUnix: bigint,
  giftTier: PremiumTierValue
): PremiumGiftTierAction => {
  if (
    isPremiumSubscriptionActive(recipientExpiryUnix) &&
    isActivePremiumTier(recipientTier) &&
    giftTier === recipientTier
  ) {
    return "renew";
  }
  if (
    isPremiumSubscriptionActive(recipientExpiryUnix) &&
    isActivePremiumTier(recipientTier) &&
    giftTier > recipientTier
  ) {
    return "upgrade";
  }
  return "subscribe";
};

/** On-chain subscription period (365 days), matching the Premium contract. */
const PREMIUM_SUBSCRIPTION_PERIOD_SECONDS = 365n * 24n * 60n * 60n;

export const computeRenewedPremiumExpiryUnix = (
  currentExpiryUnix: bigint
): bigint => {
  const nowUnix = BigInt(Math.floor(Date.now() / 1000));
  const base = currentExpiryUnix > nowUnix ? currentExpiryUnix : nowUnix;
  return base + PREMIUM_SUBSCRIPTION_PERIOD_SECONDS;
};

/** Upgrade keeps the current expiry. Subscribe and renew add one period. */
export const expiryAfterConfirmedPremiumAction = (
  action: "subscribe" | "renew" | "upgrade",
  currentExpiryUnix: bigint
): bigint => {
  if (action === "upgrade" && isPremiumSubscriptionActive(currentExpiryUnix)) {
    return currentExpiryUnix;
  }

  return computeRenewedPremiumExpiryUnix(currentExpiryUnix);
};
