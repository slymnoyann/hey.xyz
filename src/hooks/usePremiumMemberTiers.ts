import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import {
  isActivePremiumTier,
  PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import { fetchAllActivePremiumMembers } from "@/helpers/supabase/fetchActivePremiumMembers";

const PREMIUM_MEMBER_TIERS_STALE_MS = 5 * 60 * 1000;

export const premiumMemberTiersQueryKey = ["premiumMemberTiers"] as const;

const readPremiumMemberTiers = async (): Promise<
  Map<string, PremiumTierValue>
> => {
  const members = await fetchAllActivePremiumMembers();
  const tiers = new Map<string, PremiumTierValue>();

  for (const member of members) {
    if (isActivePremiumTier(member.tier)) {
      tiers.set(member.address.toLowerCase(), member.tier);
    }
  }

  return tiers;
};

export const premiumMemberTiersQueryOptions = {
  queryFn: readPremiumMemberTiers,
  queryKey: premiumMemberTiersQueryKey,
  staleTime: PREMIUM_MEMBER_TIERS_STALE_MS
} as const;

/**
 * Every active premium member's tier, read once in bulk and shared by every
 * account search (mentions, the search box, the search page, people pickers).
 * Until it loads, everyone reads as `NONE`, so results show in API order.
 */
const usePremiumMemberTiers = (
  enabled = true
): ((address: string) => PremiumTierValue) => {
  const { data } = useQuery({ ...premiumMemberTiersQueryOptions, enabled });

  return useCallback(
    (address: string) => data?.get(address.toLowerCase()) ?? PremiumTier.NONE,
    [data]
  );
};

export default usePremiumMemberTiers;
