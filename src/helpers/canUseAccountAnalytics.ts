import { isActivePremiumTier } from "@/data/premium";
import { isPremiumSubscriptionActive } from "@/helpers/isPremiumSubscriptionActive";

export const canUseAccountAnalytics = (
  tier: number,
  expiryUnix: bigint,
  isLoading = false
): boolean =>
  !isLoading &&
  isActivePremiumTier(tier) &&
  isPremiumSubscriptionActive(expiryUnix);
