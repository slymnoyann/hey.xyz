import type { QueryClient } from "@tanstack/react-query";
import type { Address } from "viem";
import { normalizePremiumAccountKey } from "@/helpers/premiumRepostFeedOnChainReads";

const GLOBAL_PREMIUM_ELIGIBILITY_QUERY_KEY = [
  "premiumRepostAuthors",
  "globalEligibility"
] as const;

type GlobalPremiumEligibilityMap = Map<string, boolean>;

const readGlobalPremiumEligibilityMap = (
  queryClient: QueryClient
): GlobalPremiumEligibilityMap =>
  queryClient.getQueryData<GlobalPremiumEligibilityMap>(
    GLOBAL_PREMIUM_ELIGIBILITY_QUERY_KEY
  ) ?? new Map<string, boolean>();

const writeGlobalPremiumEligibilityMap = (
  queryClient: QueryClient,
  map: GlobalPremiumEligibilityMap
): void => {
  queryClient.setQueryData(GLOBAL_PREMIUM_ELIGIBILITY_QUERY_KEY, map);
};

export const resolveEligiblePremiumAuthorsFromCache = (
  queryClient: QueryClient,
  addresses: readonly Address[]
): Set<string> | null => {
  const globalMap = readGlobalPremiumEligibilityMap(queryClient);
  const eligible = new Set<string>();

  for (const address of addresses) {
    const key = normalizePremiumAccountKey(address);
    const cached = globalMap.get(key);

    if (cached === undefined) {
      return null;
    }

    if (cached) {
      eligible.add(key);
    }
  }

  return eligible;
};

export const collectUncachedPremiumAuthorAddresses = (
  queryClient: QueryClient,
  addresses: readonly Address[]
): Address[] => {
  const globalMap = readGlobalPremiumEligibilityMap(queryClient);
  const missing: Address[] = [];
  const seen = new Set<string>();

  for (const address of addresses) {
    const key = normalizePremiumAccountKey(address);

    if (seen.has(key) || globalMap.has(key)) {
      continue;
    }

    seen.add(key);
    missing.push(address);
  }

  return missing;
};

export const mergePremiumEligibilityIntoGlobalCache = (
  queryClient: QueryClient,
  checkedAddresses: readonly Address[],
  eligibleAuthors: ReadonlySet<string>
): Set<string> => {
  const globalMap = new Map(readGlobalPremiumEligibilityMap(queryClient));
  const eligible = new Set<string>();

  for (const address of checkedAddresses) {
    const key = normalizePremiumAccountKey(address);
    const isEligible = eligibleAuthors.has(key);
    globalMap.set(key, isEligible);

    if (isEligible) {
      eligible.add(key);
    }
  }

  writeGlobalPremiumEligibilityMap(queryClient, globalMap);

  return eligible;
};

export const readGlobalEligiblePremiumAuthorsForAddresses = (
  queryClient: QueryClient,
  addresses: readonly Address[]
): Set<string> => {
  const cached = resolveEligiblePremiumAuthorsFromCache(queryClient, addresses);

  if (cached) {
    return cached;
  }

  const globalMap = readGlobalPremiumEligibilityMap(queryClient);
  const eligible = new Set<string>();

  for (const address of addresses) {
    const key = normalizePremiumAccountKey(address);

    if (globalMap.get(key)) {
      eligible.add(key);
    }
  }

  return eligible;
};
