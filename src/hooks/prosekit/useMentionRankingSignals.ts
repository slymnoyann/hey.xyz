import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { PremiumTierValue } from "@/data/premium";
import { fetchConnectFollowerCounts } from "@/helpers/fetchConnectFollowerCounts";
import usePremiumMemberTiers from "@/hooks/usePremiumMemberTiers";

/**
 * Signals mention suggestions are ranked with (see `rankAccountSearch`): the
 * premium tier of every member, read in bulk once for the whole app, and
 * follower counts, ten accounts per alias batch, kept for the session so
 * typing more letters reuses what is already known.
 */

const FOLLOWER_COUNTS_STALE_MS = 10 * 60 * 1000;

const followerCountCache = new Map<string, number>();

const readFollowerCounts = async (
  addresses: readonly string[]
): Promise<Map<string, number>> => {
  const missing = addresses.filter(
    (address) => !followerCountCache.has(address)
  );

  if (missing.length) {
    const fetched = await fetchConnectFollowerCounts(missing);

    for (const [address, count] of fetched) {
      followerCountCache.set(address.toLowerCase(), count);
    }
  }

  const counts = new Map<string, number>();

  for (const address of addresses) {
    const count = followerCountCache.get(address);

    if (typeof count === "number") {
      counts.set(address, count);
    }
  }

  return counts;
};

export interface MentionRankingSignals {
  followersOf: (address: string) => number | undefined;
  tierOf: (address: string) => PremiumTierValue;
}

const useMentionRankingSignals = (
  addresses: readonly string[],
  enabled = true
): MentionRankingSignals => {
  const addressKey = useMemo(
    () =>
      [...new Set(addresses.map((address) => address.toLowerCase()))].sort(),
    [addresses]
  );

  const tierOf = usePremiumMemberTiers(enabled);

  const { data: followerCounts } = useQuery({
    enabled: enabled && addressKey.length > 0,
    placeholderData: (previous) => previous,
    queryFn: () => readFollowerCounts(addressKey),
    queryKey: ["mentionFollowerCounts", addressKey.join(",")],
    staleTime: FOLLOWER_COUNTS_STALE_MS
  });

  return useMemo<MentionRankingSignals>(
    () => ({
      followersOf: (address) => {
        const key = address.toLowerCase();

        return (
          followerCounts?.get(key) ?? followerCountCache.get(key) ?? undefined
        );
      },
      tierOf
    }),
    [followerCounts, tierOf]
  );
};

export default useMentionRankingSignals;
