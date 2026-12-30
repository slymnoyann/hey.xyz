import type { QueryClient } from "@tanstack/react-query";
import type { Address, PublicClient } from "viem";
import { isAddress } from "viem";
import { CHAIN } from "@/data/chain";
import { CONTRACTS } from "@/data/contracts";
import { PremiumTier } from "@/data/premium";
import {
  forEachChunkInParallelWaves,
  MULTICALL_AUTHOR_SOCIAL_PAYMENT_CHUNK,
  MULTICALL_PARALLEL_WAVE_SIZE
} from "@/helpers/multicallChunkedExecution";
import { normalizePremiumAccountKey } from "@/helpers/premiumRepostFeedOnChainReads";
import {
  PREMIUM_CONTRACT_ADDRESS,
  PREMIUM_SUBSCRIPTION_READ_ABI
} from "@/helpers/premiumSubscriptionAbi";
import { SOCIAL_PAYMENT_AUTHOR_EARNINGS_READ_ABI } from "@/helpers/socialPaymentActionAbi";
import { feedPostPairKey } from "@/helpers/socialPaymentFeeOnChainReads";

const socialPaymentAuthorEarningsQueryKey = (
  pairKey: string
): readonly [string, number, string] => [
  "socialPaymentAuthorEarningsWei",
  CHAIN.id,
  pairKey
];

const premiumHasMinTierProQueryKey = (
  address: string
): readonly [string, number, string] => [
  "premiumHasMinTierPro",
  CHAIN.id,
  normalizePremiumAccountKey(address)
];

const dedupeFeedPostKeys = (
  keys: Array<{ feedAddress: Address; postId: bigint }>
): Array<{ feedAddress: Address; postId: bigint }> => {
  const seen = new Set<string>();
  const deduped: Array<{ feedAddress: Address; postId: bigint }> = [];
  for (const key of keys) {
    const pairKey = feedPostPairKey(key.feedAddress, key.postId);
    if (seen.has(pairKey)) {
      continue;
    }
    seen.add(pairKey);
    deduped.push(key);
  }
  return deduped;
};

const dedupePremiumAddresses = (addresses: readonly Address[]): Address[] => {
  const seen = new Set<string>();
  const deduped: Address[] = [];
  for (const address of addresses) {
    const normalized = normalizePremiumAccountKey(address);
    if (!isAddress(normalized) || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    deduped.push(normalized as Address);
  }
  return deduped;
};

const readCachedAuthorEarnings = (
  queryClient: QueryClient,
  keys: Array<{ feedAddress: Address; postId: bigint }>
): {
  map: Map<string, bigint>;
  missingKeys: Array<{ feedAddress: Address; postId: bigint }>;
} => {
  const map = new Map<string, bigint>();
  const missingKeys: Array<{ feedAddress: Address; postId: bigint }> = [];

  for (const key of keys) {
    const pairKey = feedPostPairKey(key.feedAddress, key.postId);
    const cached = queryClient.getQueryData<bigint>(
      socialPaymentAuthorEarningsQueryKey(pairKey)
    );
    if (cached !== undefined) {
      map.set(pairKey, cached);
      continue;
    }
    missingKeys.push(key);
  }

  return { map, missingKeys: dedupeFeedPostKeys(missingKeys) };
};

const readCachedPremiumEligibility = (
  queryClient: QueryClient,
  addresses: readonly Address[]
): {
  eligibleAuthors: Set<string>;
  missingAddresses: Address[];
} => {
  const eligibleAuthors = new Set<string>();
  const missingAddresses: Address[] = [];

  for (const address of dedupePremiumAddresses(addresses)) {
    const normalized = normalizePremiumAccountKey(address);
    const cached = queryClient.getQueryData<boolean>(
      premiumHasMinTierProQueryKey(normalized)
    );
    if (cached === true) {
      eligibleAuthors.add(normalized);
      continue;
    }
    if (cached === false) {
      continue;
    }
    missingAddresses.push(address);
  }

  return { eligibleAuthors, missingAddresses };
};

const cacheAuthorEarningsResults = (
  queryClient: QueryClient,
  keys: Array<{ feedAddress: Address; postId: bigint }>,
  values: bigint[]
): Map<string, bigint> => {
  const map = new Map<string, bigint>();
  keys.forEach((key, index) => {
    const pairKey = feedPostPairKey(key.feedAddress, key.postId);
    const value = values[index] ?? 0n;
    queryClient.setQueryData(
      socialPaymentAuthorEarningsQueryKey(pairKey),
      value,
      { updatedAt: Date.now() }
    );
    map.set(pairKey, value);
  });
  return map;
};

type CombinedMulticallItem =
  | {
      kind: "earnings";
      key: { feedAddress: Address; postId: bigint };
    }
  | {
      kind: "premium";
      address: Address;
    };

const buildCombinedMulticallContracts = (items: CombinedMulticallItem[]) =>
  items.map((item) => {
    if (item.kind === "earnings") {
      return {
        abi: SOCIAL_PAYMENT_AUTHOR_EARNINGS_READ_ABI,
        address: CONTRACTS.socialPaymentAction,
        args: [item.key.feedAddress, item.key.postId] as const,
        functionName: "authorEarningsWeiForFeedPost" as const
      };
    }

    return {
      abi: PREMIUM_SUBSCRIPTION_READ_ABI,
      address: PREMIUM_CONTRACT_ADDRESS,
      args: [item.address, PremiumTier.PRO] as const,
      functionName: "hasMinTier" as const
    };
  });

interface MulticallSocialPaymentReadsOptions {
  multicallChunkSize?: number;
}

const multicallSocialPaymentAndPremiumReads = async (
  client: PublicClient,
  earningsKeys: Array<{ feedAddress: Address; postId: bigint }>,
  premiumAddresses: readonly Address[],
  options?: MulticallSocialPaymentReadsOptions
): Promise<{
  earningsByPair: Map<string, bigint>;
  eligiblePremiumAuthors: Set<string>;
}> => {
  const multicallChunkSize =
    options?.multicallChunkSize ?? MULTICALL_AUTHOR_SOCIAL_PAYMENT_CHUNK;
  const dedupedEarningsKeys = dedupeFeedPostKeys(earningsKeys);
  const dedupedPremiumAddresses = dedupePremiumAddresses(premiumAddresses);
  const items: CombinedMulticallItem[] = [
    ...dedupedEarningsKeys.map((key) => ({ key, kind: "earnings" as const })),
    ...dedupedPremiumAddresses.map((address) => ({
      address,
      kind: "premium" as const
    }))
  ];

  const earningsByPair = new Map<string, bigint>();
  const eligiblePremiumAuthors = new Set<string>();

  await forEachChunkInParallelWaves(
    items,
    multicallChunkSize,
    MULTICALL_PARALLEL_WAVE_SIZE,
    async (chunk) => {
      const batch = await client.multicall({
        allowFailure: true,
        contracts: buildCombinedMulticallContracts(chunk)
      });

      for (let chunkIndex = 0; chunkIndex < chunk.length; chunkIndex++) {
        const item = chunk[chunkIndex];
        const result = batch[chunkIndex];
        if (!item || !result) {
          continue;
        }

        if (item.kind === "earnings") {
          const pairKey = feedPostPairKey(
            item.key.feedAddress,
            item.key.postId
          );
          earningsByPair.set(
            pairKey,
            result.status === "success" ? (result.result as bigint) : 0n
          );
          continue;
        }

        if (item.kind === "premium") {
          const isEligible =
            result.status === "success" && (result.result as boolean) === true;
          if (isEligible) {
            eligiblePremiumAuthors.add(
              normalizePremiumAccountKey(item.address)
            );
          }
        }
      }
    }
  );

  return { earningsByPair, eligiblePremiumAuthors };
};

export {
  authorEarningsWeiMapForFeedPostKeysCached,
  fetchPremiumAllPostsRepostEligibleAuthorsCached
} from "@/helpers/socialPaymentOnChainFeedGate";

export const fetchSocialPaymentAndPremiumReadsCached = async (
  queryClient: QueryClient,
  client: PublicClient,
  earningsKeys: Array<{ feedAddress: Address; postId: bigint }>,
  premiumAddresses: readonly Address[],
  options?: MulticallSocialPaymentReadsOptions
): Promise<{
  earningsByPair: Map<string, bigint>;
  eligiblePremiumAuthors: Set<string>;
}> => {
  const dedupedEarningsKeys = dedupeFeedPostKeys(earningsKeys);
  const dedupedPremiumAddresses = dedupePremiumAddresses(premiumAddresses);
  const { map: cachedEarnings, missingKeys: missingEarningsKeys } =
    readCachedAuthorEarnings(queryClient, dedupedEarningsKeys);
  const { eligibleAuthors, missingAddresses } = readCachedPremiumEligibility(
    queryClient,
    dedupedPremiumAddresses
  );

  if (missingEarningsKeys.length === 0 && missingAddresses.length === 0) {
    return {
      earningsByPair: cachedEarnings,
      eligiblePremiumAuthors: eligibleAuthors
    };
  }

  const { earningsByPair, eligiblePremiumAuthors } =
    await multicallSocialPaymentAndPremiumReads(
      client,
      missingEarningsKeys,
      missingAddresses,
      options
    );

  const mergedEarnings = new Map(cachedEarnings);
  for (const [pairKey, value] of cacheAuthorEarningsResults(
    queryClient,
    missingEarningsKeys,
    missingEarningsKeys.map(
      (key) =>
        earningsByPair.get(feedPostPairKey(key.feedAddress, key.postId)) ?? 0n
    )
  )) {
    mergedEarnings.set(pairKey, value);
  }

  const mergedEligibleAuthors = new Set(eligibleAuthors);
  for (const address of missingAddresses) {
    const normalized = normalizePremiumAccountKey(address);
    const isEligible = eligiblePremiumAuthors.has(normalized);
    queryClient.setQueryData(
      premiumHasMinTierProQueryKey(normalized),
      isEligible,
      { updatedAt: Date.now() }
    );
    if (isEligible) {
      mergedEligibleAuthors.add(normalized);
    }
  }

  return {
    earningsByPair: mergedEarnings,
    eligiblePremiumAuthors: mergedEligibleAuthors
  };
};
