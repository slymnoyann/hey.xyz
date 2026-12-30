import type { SupabaseClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  normalizeReferrerLocalName,
  REFERRAL_ACCOUNTS_BULK_CHUNK,
  resolveAccountsBulkByLocalNames
} from "./referralLens.ts";
import {
  isActivePremium,
  isSameReferralAddress,
  normalizeReferralAddress
} from "./referralPremium.ts";

export const REFERRAL_RESOLVE_RUN_CAP = 100;

interface PendingResolverRow {
  id: string;
  referee_address: string;
  referrer_local_name: string;
}

export interface ResolvePendingReferrerResult {
  chunks_failed: number;
  invalidated: number;
  not_premium: number;
  resolved: number;
  still_pending: number;
}

export const resolvePendingReferrerAddresses = async (
  supabase: SupabaseClient
): Promise<ResolvePendingReferrerResult> => {
  const result: ResolvePendingReferrerResult = {
    chunks_failed: 0,
    invalidated: 0,
    not_premium: 0,
    resolved: 0,
    still_pending: 0
  };

  const { data: rows, error } = await supabase
    .from("referral_registrations")
    .select("id, referee_address, referrer_local_name")
    .eq("status", "pending_resolver")
    .order("registered_at", { ascending: true })
    .limit(REFERRAL_RESOLVE_RUN_CAP);

  if (error) {
    console.error("Failed to load pending_resolver rows:", error.message);
    return result;
  }

  const pendingRows = (rows ?? []) as PendingResolverRow[];

  if (pendingRows.length === 0) {
    return result;
  }

  const uniqueLocalNames = [
    ...new Set(
      pendingRows.map((row) =>
        normalizeReferrerLocalName(row.referrer_local_name)
      )
    )
  ];

  const addressByLocalName = new Map<string, string>();

  for (
    let offset = 0;
    offset < uniqueLocalNames.length;
    offset += REFERRAL_ACCOUNTS_BULK_CHUNK
  ) {
    const chunk = uniqueLocalNames.slice(
      offset,
      offset + REFERRAL_ACCOUNTS_BULK_CHUNK
    );

    try {
      const resolved = await resolveAccountsBulkByLocalNames(chunk);
      for (const [localName, address] of resolved.entries()) {
        addressByLocalName.set(localName, normalizeReferralAddress(address));
      }
    } catch {
      result.chunks_failed += 1;
    }
  }

  for (const row of pendingRows) {
    const localName = normalizeReferrerLocalName(row.referrer_local_name);
    const referrerAddress = addressByLocalName.get(localName);

    if (!referrerAddress) {
      if (result.chunks_failed > 0) {
        result.still_pending += 1;
        continue;
      }

      const { error: invalidError } = await supabase
        .from("referral_registrations")
        .update({
          invalid_reason: "invalid_referrer",
          status: "invalid"
        })
        .eq("id", row.id)
        .eq("status", "pending_resolver");

      if (!invalidError) {
        result.invalidated += 1;
      }

      continue;
    }

    if (isSameReferralAddress(referrerAddress, row.referee_address)) {
      const { error: selfError } = await supabase
        .from("referral_registrations")
        .update({
          invalid_reason: "self_referral",
          status: "invalid"
        })
        .eq("id", row.id)
        .eq("status", "pending_resolver");

      if (!selfError) {
        result.invalidated += 1;
      }

      continue;
    }

    const isPremium = await isActivePremium(supabase, referrerAddress);

    if (!isPremium) {
      const { error: premiumError } = await supabase
        .from("referral_registrations")
        .update({
          invalid_reason: "referrer_not_premium",
          referrer_address: referrerAddress,
          resolved_at: new Date().toISOString(),
          status: "invalid"
        })
        .eq("id", row.id)
        .eq("status", "pending_resolver");

      if (!premiumError) {
        result.not_premium += 1;
      }

      continue;
    }

    const { error: resolveError } = await supabase
      .from("referral_registrations")
      .update({
        referrer_address: referrerAddress,
        resolved_at: new Date().toISOString(),
        status: "pending"
      })
      .eq("id", row.id)
      .eq("status", "pending_resolver");

    if (!resolveError) {
      result.resolved += 1;
    }
  }

  return result;
};
