import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PremiumTier } from "@/data/premium";
import {
  ensurePremiumTier,
  premiumTierQueryKey
} from "@/helpers/prefetchPremiumTiers";

vi.mock("@/helpers/lazyLensPublicClient", () => ({
  getLazyLensPublicClient: vi.fn(async () => ({
    multicall: vi.fn()
  }))
}));

vi.mock("@/helpers/premiumSubscriptionBatchReads", () => ({
  readPremiumSubscriptionStatesBatch: vi.fn(
    async (_client, addresses: string[]) => {
      const states = new Map();
      for (const address of addresses) {
        states.set(address.toLowerCase(), {
          address,
          expiryUnix: 9_999_999_999n,
          tier: PremiumTier.PRO
        });
      }
      return states;
    }
  )
}));

describe("ensurePremiumTier", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("resolves even when React Query already marked the key as fetching", async () => {
    const address = "0x1111111111111111111111111111111111111111";
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });
    const key = premiumTierQueryKey(address);

    // Simulate useQuery: fetchStatus is "fetching" before queryFn awaits ensure.
    queryClient.setQueryDefaults(key, {});
    const fetchPromise = queryClient.fetchQuery({
      queryFn: () => ensurePremiumTier(address, queryClient),
      queryKey: key,
      staleTime: 60_000
    });

    await expect(fetchPromise).resolves.toEqual({
      expiry: 9_999_999_999n,
      tier: PremiumTier.PRO
    });
  });

  it("reads the chain again when a cached tier is refreshed", async () => {
    const address = "0x2222222222222222222222222222222222222222";
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });

    queryClient.setQueryData(premiumTierQueryKey(address), {
      expiry: 1n,
      tier: PremiumTier.NONE
    });

    await expect(
      ensurePremiumTier(address, queryClient, { fresh: true })
    ).resolves.toEqual({
      expiry: 9_999_999_999n,
      tier: PremiumTier.PRO
    });
  });
});
