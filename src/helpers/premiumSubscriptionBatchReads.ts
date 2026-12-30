import type { Address, PublicClient } from "viem";
import { CONTRACTS } from "@/data/contracts";
import type { PremiumTierValue } from "@/data/premium";
import {
  forEachChunkInParallelWaves,
  MULTICALL_PARALLEL_WAVE_SIZE
} from "@/helpers/multicallChunkedExecution";
import { PIN_POST_ACCOUNT_ACTION_READ_ABI } from "@/helpers/pinPostAccountActionAbi";
import {
  PREMIUM_CONTRACT_ADDRESS,
  PREMIUM_SUBSCRIPTION_READ_ABI
} from "@/helpers/premiumSubscriptionAbi";

/** Two contract reads per address (`tierOf` + `expiryOf`). */
const MULTICALL_PREMIUM_SUBSCRIPTION_CHUNK = 150;

interface PremiumSubscriptionOnChainState {
  address: Address;
  expiryUnix: bigint;
  tier: PremiumTierValue;
}

const HEX_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

const normalizePremiumAddressKey = (address: string): string =>
  address.toLowerCase();

const isHexAddress = (address: string): address is Address =>
  HEX_ADDRESS_PATTERN.test(address);

const dedupePremiumAddresses = (addresses: readonly Address[]): Address[] =>
  [
    ...new Set(
      addresses
        .map((address) => address.toLowerCase())
        .filter((address) => isHexAddress(address))
    )
  ] as Address[];

const buildPremiumSubscriptionMulticallContracts = (addresses: Address[]) =>
  addresses.flatMap((address) => [
    {
      abi: PREMIUM_SUBSCRIPTION_READ_ABI,
      address: PREMIUM_CONTRACT_ADDRESS,
      args: [address] as const,
      functionName: "tierOf" as const
    },
    {
      abi: PREMIUM_SUBSCRIPTION_READ_ABI,
      address: PREMIUM_CONTRACT_ADDRESS,
      args: [address] as const,
      functionName: "expiryOf" as const
    }
  ]);

export const readPremiumSubscriptionStatesBatch = async (
  client: PublicClient,
  addresses: readonly Address[]
): Promise<Map<string, PremiumSubscriptionOnChainState>> => {
  const deduped = dedupePremiumAddresses(addresses);
  const states = new Map<string, PremiumSubscriptionOnChainState>();

  await forEachChunkInParallelWaves(
    deduped,
    MULTICALL_PREMIUM_SUBSCRIPTION_CHUNK,
    MULTICALL_PARALLEL_WAVE_SIZE,
    async (chunk) => {
      const batch = await client.multicall({
        allowFailure: true,
        contracts: buildPremiumSubscriptionMulticallContracts(chunk)
      });

      for (let index = 0; index < chunk.length; index++) {
        const address = chunk[index];
        const tierResult = batch[index * 2];
        const expiryResult = batch[index * 2 + 1];

        if (
          !address ||
          tierResult?.status !== "success" ||
          expiryResult?.status !== "success"
        ) {
          continue;
        }

        states.set(normalizePremiumAddressKey(address), {
          address,
          expiryUnix: BigInt(expiryResult.result),
          tier: Number(tierResult.result) as PremiumTierValue
        });
      }
    }
  );

  return states;
};

export interface PremiumAndPinnedPostReads {
  pinnedPostIds: Map<string, bigint>;
  states: Map<string, PremiumSubscriptionOnChainState>;
}

/**
 * One multicall for profile chrome: premium tier/expiry plus pinned post ids.
 * Feed-only premium reads stay on {@link readPremiumSubscriptionStatesBatch}.
 */
export const readPremiumTiersAndPinnedPostIds = async (
  client: PublicClient,
  premiumAddresses: readonly Address[],
  pinAddresses: readonly Address[]
): Promise<PremiumAndPinnedPostReads> => {
  const dedupedPremium = dedupePremiumAddresses(premiumAddresses);
  const dedupedPins = dedupePremiumAddresses(pinAddresses);
  const states = new Map<string, PremiumSubscriptionOnChainState>();
  const pinnedPostIds = new Map<string, bigint>();

  if (dedupedPremium.length === 0 && dedupedPins.length === 0) {
    return { pinnedPostIds, states };
  }

  const contracts = [
    ...buildPremiumSubscriptionMulticallContracts(dedupedPremium),
    ...dedupedPins.map((address) => ({
      abi: PIN_POST_ACCOUNT_ACTION_READ_ABI,
      address: CONTRACTS.pinPostAccountAction,
      args: [address] as const,
      functionName: "pinnedPosts" as const
    }))
  ];

  const batch = await client.multicall({
    allowFailure: true,
    contracts
  });

  for (let index = 0; index < dedupedPremium.length; index++) {
    const address = dedupedPremium[index];
    const tierResult = batch[index * 2];
    const expiryResult = batch[index * 2 + 1];

    if (
      !address ||
      tierResult?.status !== "success" ||
      expiryResult?.status !== "success"
    ) {
      continue;
    }

    states.set(normalizePremiumAddressKey(address), {
      address,
      expiryUnix: BigInt(expiryResult.result),
      tier: Number(tierResult.result) as PremiumTierValue
    });
  }

  const pinOffset = dedupedPremium.length * 2;

  for (let index = 0; index < dedupedPins.length; index++) {
    const address = dedupedPins[index];
    const pinResult = batch[pinOffset + index];

    if (!address || pinResult?.status !== "success") {
      continue;
    }

    pinnedPostIds.set(
      normalizePremiumAddressKey(address),
      BigInt(pinResult.result as bigint | number)
    );
  }

  return { pinnedPostIds, states };
};
