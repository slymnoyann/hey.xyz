import { useQuery } from "@tanstack/react-query";
import type { Address } from "viem";
import type { BridgeAsset } from "@/helpers/bridge/assets";
import { readCachedBridgeHoldings } from "@/helpers/bridge/balanceCache";

export interface BridgeBalance {
  /** Null while nothing is known, which is not the same as nothing held. */
  balance: bigint | null;
  refresh: () => void;
  state: "error" | "loading" | "none" | "ready";
}

/** Read this recently, by the list it was picked from too, a balance stands. */
const FRESH_MS = 15_000;

/** What the wallet holds of the asset it is about to send. */
const useBridgeBalance = (
  account: Address | null,
  { chain, token }: BridgeAsset
): BridgeBalance => {
  const tokenAddress = token?.address.toLowerCase() ?? "";
  const readKept = () =>
    account ? readCachedBridgeHoldings(account).get(chain.id) : undefined;
  const { data, isError, isPlaceholderData, refetch } = useQuery({
    enabled: Boolean(account && token),
    initialData: () => {
      const kept = readKept();

      return kept && Date.now() - kept.at < FRESH_MS
        ? kept.balances.get(tokenAddress)
        : undefined;
    },
    initialDataUpdatedAt: () => readKept()?.at,
    // An older one stands in while the live read runs. It is marked as loading,
    // so Max and the checks still wait for the fresh number.
    placeholderData: () => readKept()?.balances.get(tokenAddress),
    queryFn: async () => {
      const { readTokenBalance } = await import(
        "@/helpers/bridge/readTokenBalance"
      );

      return readTokenBalance({
        account: account as Address,
        chainId: chain.id,
        tokenAddress: tokenAddress as Address
      });
    },
    queryKey: ["bridge", "balance", account, chain.id, tokenAddress],
    refetchOnWindowFocus: "always",
    retry: 1,
    staleTime: FRESH_MS
  });

  return {
    balance: data ?? null,
    refresh: () => void refetch(),
    state: account
      ? isError
        ? "error"
        : data === undefined || isPlaceholderData
          ? "loading"
          : "ready"
      : "none"
  };
};

export default useBridgeBalance;
