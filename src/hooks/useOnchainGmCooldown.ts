import { useMemo } from "react";
import type { Address } from "viem";
import { useReadContract } from "wagmi";
import { readContractQueryKey } from "wagmi/query";
import { ONCHAIN_GM_ABI, type OnchainGmNetwork } from "@/data/onchainGm";

const ONCHAIN_GM_COOLDOWN_GC_BUFFER_MS = 10 * 60_000;

interface UseOnchainGmCooldownArgs {
  address?: Address;
  enabled: boolean;
  network: OnchainGmNetwork;
}

const getMsUntilNextUtcMidnight = (): number => {
  const now = new Date();
  const nextUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
    0
  );

  return Math.max(0, nextUtcMidnight - now.getTime());
};

const getOnchainGmCooldownScopeKey = (
  network: OnchainGmNetwork,
  address?: Address
): string =>
  [
    "onchainGmCooldown",
    network.chainId,
    network.gmContract?.toLowerCase() ?? "no-gm",
    address?.toLowerCase() ?? "anonymous"
  ].join(":");

export const getOnchainGmCooldownQueryKey = (
  network: OnchainGmNetwork,
  address?: Address
) => {
  if (!address || !network.gmContract) {
    return null;
  }

  return readContractQueryKey({
    abi: ONCHAIN_GM_ABI,
    address: network.gmContract,
    args: [address],
    chainId: network.chainId,
    functionName: "timeUntilNextGM",
    scopeKey: getOnchainGmCooldownScopeKey(network, address)
  });
};

const useOnchainGmCooldown = ({
  address,
  enabled,
  network
}: UseOnchainGmCooldownArgs) => {
  const scopeKey = useMemo(
    () => getOnchainGmCooldownScopeKey(network, address),
    [address, network.chainId, network.gmContract]
  );
  const msUntilNextUtcMidnight = useMemo(() => getMsUntilNextUtcMidnight(), []);

  return useReadContract({
    abi: ONCHAIN_GM_ABI,
    address: network.gmContract,
    args: address ? [address] : undefined,
    chainId: network.chainId,
    functionName: "timeUntilNextGM",
    query: {
      enabled: enabled && Boolean(address) && Boolean(network.gmContract),
      gcTime: msUntilNextUtcMidnight + ONCHAIN_GM_COOLDOWN_GC_BUFFER_MS,
      staleTime: msUntilNextUtcMidnight
    },
    scopeKey
  });
};

export default useOnchainGmCooldown;
