import type { SupabaseClient } from "npm:@supabase/supabase-js@2.49.8";
import { type Address, getAddress } from "npm:viem@2.21.54";
import {
  PREMIUM_TIER_BASIC,
  PREMIUM_TIER_ENTERPRISE,
  PREMIUM_TIER_PRO
} from "./premiumChain.ts";

const REFERRAL_PREMIUM_TIERS = [
  PREMIUM_TIER_BASIC,
  PREMIUM_TIER_PRO,
  PREMIUM_TIER_ENTERPRISE
] as const;

export const normalizeReferralAddress = (address: string): string =>
  getAddress(address).toLowerCase();

export const isActivePremium = async (
  supabase: SupabaseClient,
  address: string
): Promise<boolean> => {
  const normalized = normalizeReferralAddress(address);
  const { data, error } = await supabase
    .from("premium_members")
    .select("address")
    .eq("address", normalized)
    .in("tier", [...REFERRAL_PREMIUM_TIERS])
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    console.error("Premium lookup failed:", error.message);
    return false;
  }

  return Boolean(data?.address);
};

export const isSameReferralAddress = (left: string, right: string): boolean =>
  normalizeReferralAddress(left) === normalizeReferralAddress(right);

export const assertValidAddress = (value: string): Address | null => {
  try {
    return getAddress(value);
  } catch {
    return null;
  }
};
