import { isActivePremiumTier } from "@/data/premium";
import type { ActivePremiumMemberRow } from "@/helpers/supabase/fetchActivePremiumMembers";

export const buildActivePremiumMemberAddressSet = (
  members: readonly ActivePremiumMemberRow[]
): Set<string> => {
  const addresses = new Set<string>();

  for (const member of members) {
    if (!isActivePremiumTier(member.tier)) {
      continue;
    }

    addresses.add(member.address.toLowerCase());
  }

  return addresses;
};
