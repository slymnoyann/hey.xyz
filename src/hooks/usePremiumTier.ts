import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Address } from "viem";
import { PremiumTier, type PremiumTierValue } from "@/data/premium";
import { getLazyLensPublicClient } from "@/helpers/lazyLensPublicClient";
import {
  ensurePremiumTier,
  readSharedPremiumTier
} from "@/helpers/prefetchPremiumTiers";
import {
  PREMIUM_CONTRACT_ADDRESS,
  PREMIUM_SUBSCRIPTION_READ_ABI
} from "@/helpers/premiumSubscriptionAbi";
import {
  DEFAULT_PREMIUM_TIER_STALE_MS,
  normalizePremiumTierAddress,
  type PremiumTierQueryData,
  premiumTierQueryKey
} from "@/helpers/premiumTierQuery";
import { readServerViewSeededPremiumTier } from "@/helpers/serverViewSeed";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const HEX_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const PREMIUM_TIER_ENSURE_TIMEOUT_MS = 12_000;

interface UsePremiumTierOptions {
  /**
   * Read the contract instead of the shared member list. For the viewer's own
   * plan (always on) and for anything that leads to a payment.
   */
  onChain?: boolean;
  staleTime?: number;
}

const readPremiumTierDirect = async (
  address: Address
): Promise<PremiumTierQueryData> => {
  const client = await getLazyLensPublicClient();
  const [tier, expiry] = await Promise.all([
    client.readContract({
      abi: PREMIUM_SUBSCRIPTION_READ_ABI,
      address: PREMIUM_CONTRACT_ADDRESS,
      args: [address],
      functionName: "tierOf"
    }),
    client.readContract({
      abi: PREMIUM_SUBSCRIPTION_READ_ABI,
      address: PREMIUM_CONTRACT_ADDRESS,
      args: [address],
      functionName: "expiryOf"
    })
  ]);

  return { expiry, tier };
};

const withTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });

const usePremiumTier = (
  address: string | undefined | null,
  options?: UsePremiumTierOptions
) => {
  const normalizedAddress =
    typeof address === "string" && HEX_ADDRESS_PATTERN.test(address)
      ? normalizePremiumTierAddress(address)
      : null;
  const { currentAccount } = useAccountStore();
  const onChain =
    options?.onChain === true ||
    (normalizedAddress !== null &&
      currentAccount?.address.toLowerCase() === normalizedAddress);
  // The badge of the same account may have just filled this entry from the
  // list; a payment screen must not take that for a chain read.
  const staleTime = options?.onChain
    ? 0
    : (options?.staleTime ?? DEFAULT_PREMIUM_TIER_STALE_MS);
  const queryClient = useQueryClient();
  const seededTier = readServerViewSeededPremiumTier(normalizedAddress);

  const query = useQuery({
    enabled: Boolean(normalizedAddress),
    gcTime: 30 * 60_000,
    initialData: seededTier,
    initialDataUpdatedAt: seededTier ? Date.now() : undefined,
    queryFn: async (): Promise<PremiumTierQueryData> => {
      const user = normalizedAddress as Address;
      const shared = onChain ? null : await readSharedPremiumTier(user);

      if (shared) {
        return shared;
      }

      try {
        return await withTimeout(
          ensurePremiumTier(user, queryClient, { fresh: true }),
          PREMIUM_TIER_ENSURE_TIMEOUT_MS,
          "ensurePremiumTier"
        );
      } catch {
        return readPremiumTierDirect(user);
      }
    },
    queryKey: premiumTierQueryKey(normalizedAddress ?? ""),
    staleTime
  });

  const tier = Number(query.data?.tier ?? PremiumTier.NONE) as PremiumTierValue;
  const expiry = query.data?.expiry ?? 0n;

  return {
    expiry,
    // Only true before the first resolve — refetch must not hide badges.
    hasData: query.data != null,
    isLoading: query.isPending,
    refetch: async () => {
      await query.refetch();
    },
    tier
  };
};

export default usePremiumTier;
