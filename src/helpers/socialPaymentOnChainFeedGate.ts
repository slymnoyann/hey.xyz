import type { QueryClient } from "@tanstack/react-query";
import type { Address, PublicClient } from "viem";
import { CHAIN } from "@/data/chain";
import { blockNumberCache } from "@/helpers/blockNumberCache";
import {
  collectUncachedPremiumAuthorAddresses,
  mergePremiumEligibilityIntoGlobalCache,
  readGlobalEligiblePremiumAuthorsForAddresses,
  resolveEligiblePremiumAuthorsFromCache
} from "@/helpers/globalPremiumAuthorEligibilityCache";
import {
  fingerprintEarningsKeys,
  fingerprintPremiumAddresses,
  PREMIUM_FINGERPRINT_NONE
} from "@/helpers/socialPaymentFeedGateFingerprint";
import { syncSocialPaymentFeeGateLogMaps } from "@/helpers/socialPaymentOnChainLogSync";
import { fetchSocialPaymentAndPremiumReadsCached } from "@/helpers/socialPaymentOnChainReadsCache";

export const SOCIAL_PAYMENT_FEED_GATE_QUERY_KEY_PREFIX =
  "socialPaymentFeedGate" as const;

const PREMIUM_REPOST_AUTHORS_QUERY_KEY_PREFIX = "premiumRepostAuthors" as const;

const premiumRepostAuthorsQueryKey = (addressFingerprint: string) =>
  [PREMIUM_REPOST_AUTHORS_QUERY_KEY_PREFIX, addressFingerprint] as const;

const socialPaymentFeedGateQueryKey = (
  chainId: number,
  earningsFingerprint: string,
  premiumFingerprint: string
) =>
  [
    SOCIAL_PAYMENT_FEED_GATE_QUERY_KEY_PREFIX,
    chainId,
    earningsFingerprint,
    premiumFingerprint
  ] as const;

const SOCIAL_PAYMENT_FEE_FILTER_STALE_MS_ACTIVE = 10_000;

interface SocialPaymentFeedGateInput {
  earningsKeys: Array<{ feedAddress: Address; postId: bigint }>;
  premiumAddresses: readonly Address[];
}

interface SocialPaymentFeedGateData {
  earningsByPair: Map<string, bigint>;
  eligiblePremiumAuthors: Set<string>;
  hubExecutedPostIds: Set<string>;
  settlementMap: Map<string, { authorWei: bigint; treasuryWei: bigint }>;
}

export interface FetchSocialPaymentFeedGateDataCachedOptions {
  logSyncStaleTime?: number;
  staleTime?: number;
}

const runSettlementOrchestratorSteps = async (
  queryClient: QueryClient,
  client: PublicClient,
  earningsKeys: Array<{ feedAddress: Address; postId: bigint }>,
  options?: FetchSocialPaymentFeedGateDataCachedOptions
): Promise<
  Pick<
    SocialPaymentFeedGateData,
    "earningsByPair" | "hubExecutedPostIds" | "settlementMap"
  >
> => {
  const latest = await blockNumberCache.get(client);

  const { hubExecutedPostIds, settlementMap } =
    await syncSocialPaymentFeeGateLogMaps(queryClient, client, latest, {
      logSyncStaleTime: options?.logSyncStaleTime
    });

  const { earningsByPair } = await fetchSocialPaymentAndPremiumReadsCached(
    queryClient,
    client,
    earningsKeys,
    []
  );

  return {
    earningsByPair,
    hubExecutedPostIds,
    settlementMap
  };
};

export const fetchSocialPaymentFeedGateDataCached = async (
  queryClient: QueryClient,
  client: PublicClient,
  input: SocialPaymentFeedGateInput,
  options?: FetchSocialPaymentFeedGateDataCachedOptions
): Promise<SocialPaymentFeedGateData> => {
  const chainId = client.chain?.id ?? CHAIN.id;
  const earningsFingerprint = fingerprintEarningsKeys(input.earningsKeys);
  const premiumFingerprint =
    input.premiumAddresses.length > 0
      ? fingerprintPremiumAddresses(input.premiumAddresses)
      : PREMIUM_FINGERPRINT_NONE;

  const settlementData =
    input.earningsKeys.length > 0
      ? await queryClient.fetchQuery({
          queryFn: () =>
            runSettlementOrchestratorSteps(
              queryClient,
              client,
              input.earningsKeys,
              options
            ),
          queryKey: socialPaymentFeedGateQueryKey(
            chainId,
            earningsFingerprint,
            premiumFingerprint
          ),
          staleTime:
            options?.staleTime ?? SOCIAL_PAYMENT_FEE_FILTER_STALE_MS_ACTIVE
        })
      : {
          earningsByPair: new Map<string, bigint>(),
          hubExecutedPostIds: new Set<string>(),
          settlementMap: new Map<
            string,
            { authorWei: bigint; treasuryWei: bigint }
          >()
        };

  const eligiblePremiumAuthors =
    input.premiumAddresses.length > 0
      ? await fetchPremiumAllPostsRepostEligibleAuthorsCached(
          queryClient,
          client,
          input.premiumAddresses,
          options
        )
      : new Set<string>();

  return {
    ...settlementData,
    eligiblePremiumAuthors
  };
};

export const authorEarningsWeiMapForFeedPostKeysCached = async (
  queryClient: QueryClient,
  client: PublicClient,
  keys: Array<{ feedAddress: Address; postId: bigint }>,
  options?: FetchSocialPaymentFeedGateDataCachedOptions
): Promise<Map<string, bigint>> => {
  const data = await fetchSocialPaymentFeedGateDataCached(
    queryClient,
    client,
    { earningsKeys: keys, premiumAddresses: [] },
    options
  );

  return data.earningsByPair;
};

export const fetchPremiumAllPostsRepostEligibleAuthorsCached = async (
  queryClient: QueryClient,
  client: PublicClient,
  addresses: readonly Address[],
  options?: FetchSocialPaymentFeedGateDataCachedOptions
): Promise<Set<string>> => {
  if (addresses.length === 0) {
    return new Set<string>();
  }

  const fullyCached = resolveEligiblePremiumAuthorsFromCache(
    queryClient,
    addresses
  );

  if (fullyCached) {
    return fullyCached;
  }

  const missingAddresses = collectUncachedPremiumAuthorAddresses(
    queryClient,
    addresses
  );

  if (missingAddresses.length === 0) {
    return readGlobalEligiblePremiumAuthorsForAddresses(queryClient, addresses);
  }

  const addressFingerprint = fingerprintPremiumAddresses(missingAddresses);

  const fetchedEligible = await queryClient.fetchQuery({
    queryFn: async () => {
      const { eligiblePremiumAuthors } =
        await fetchSocialPaymentAndPremiumReadsCached(
          queryClient,
          client,
          [],
          missingAddresses
        );

      return mergePremiumEligibilityIntoGlobalCache(
        queryClient,
        missingAddresses,
        eligiblePremiumAuthors
      );
    },
    queryKey: premiumRepostAuthorsQueryKey(addressFingerprint),
    staleTime: options?.staleTime ?? SOCIAL_PAYMENT_FEE_FILTER_STALE_MS_ACTIVE
  });

  void fetchedEligible;

  return readGlobalEligiblePremiumAuthorsForAddresses(queryClient, addresses);
};
