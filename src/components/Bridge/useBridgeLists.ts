import {
  keepPreviousData,
  type UseQueryResult,
  useQueries,
  useQuery
} from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import type { BridgeAsset } from "@/helpers/bridge/assets";
import { mergeBridgeChains } from "@/helpers/bridge/supplementalChains";
import { fetchGasZipChains } from "@/helpers/gaszip/api";
import {
  fetchLifiChains,
  fetchLifiToken,
  fetchLifiTokens
} from "@/helpers/lifi/api";
import {
  isLifiNativeToken,
  type LifiChain,
  type LifiToken
} from "@/helpers/lifi/types";

/** The coins a form starts on and prices by; the picker has the rest. */
const TOP_TOKENS = 20;
const PRICE_AGE_MS = 60_000;

const isSameToken = (left: LifiToken, right: LifiToken): boolean =>
  left.address.toLowerCase() === right.address.toLowerCase();

const combineTokens = (results: UseQueryResult<LifiToken | null>[]) => ({
  further: results.flatMap(({ data }) => data ?? [])
});

/**
 * The networks, and the few tokens the form itself needs of the two in use: all
 * the others are only for choosing from.
 */
const useBridgeLists = (
  /** What the form has on its two sides. */
  assets: readonly BridgeAsset[],
  needsPrices: boolean
) => {
  const lifiList = useQuery({
    queryFn: fetchLifiChains,
    queryKey: ["lifi", "chains"],
    staleTime: 60 * 60_000
  });
  const gasZipList = useQuery({
    queryFn: fetchGasZipChains,
    queryKey: ["gaszip", "chains"],
    refetchInterval: needsPrices ? PRICE_AGE_MS : false,
    staleTime: PRICE_AGE_MS
  });
  const lifiChains = lifiList.data;
  const gasZipChains = gasZipList.data;
  const lifiChainIds = useMemo(
    () => new Set((lifiChains ?? []).map((chain) => chain.id)),
    [lifiChains]
  );
  const chains = useMemo(
    () =>
      mergeBridgeChains(lifiChains ?? [], gasZipChains).filter(
        (chain) => chain.mainnet
      ),
    [gasZipChains, lifiChains]
  );
  const listedIds = [...new Set(assets.map(({ chain }) => chain.id))]
    .filter((chainId) => lifiChainIds.has(chainId))
    .sort((left, right) => left - right);
  const topList = useQuery({
    enabled: listedIds.length > 0,
    placeholderData: keepPreviousData,
    queryFn: () => fetchLifiTokens(listedIds, TOP_TOKENS),
    queryKey: ["lifi", "tokens", "form", listedIds.join(","), TOP_TOKENS],
    refetchInterval: needsPrices ? PRICE_AGE_MS : false,
    staleTime: PRICE_AGE_MS
  });
  const topTokens = topList.data;
  // One picked from further down has its price kept up to date by itself.
  const { further } = useQueries({
    combine: combineTokens,
    queries: assets.map(({ chain, token }) => ({
      enabled:
        token !== null &&
        lifiChainIds.has(chain.id) &&
        !isLifiNativeToken(token.address) &&
        Boolean(topTokens?.[chain.id]) &&
        !topTokens?.[chain.id].some((top) => isSameToken(top, token)),
      queryFn: () => fetchLifiToken(chain.id, token?.address ?? ""),
      queryKey: ["lifi", "token", chain.id, token?.address.toLowerCase()],
      refetchInterval: needsPrices ? PRICE_AGE_MS : (false as const),
      staleTime: PRICE_AGE_MS
    }))
  });

  const tokensOf = useCallback(
    (chainId: number): LifiToken[] => {
      const listed = [
        ...(topTokens?.[chainId] ?? []),
        ...further.filter((token) => token.chainId === chainId)
      ];
      const native = chains.find((chain) => chain.id === chainId)?.nativeToken;

      return native &&
        !listed.some(
          (token) =>
            token.address.toLowerCase() === native.address.toLowerCase()
        )
        ? [native, ...listed]
        : listed;
    },
    [chains, further, topTokens]
  );

  return {
    chains: chains as LifiChain[],
    gasZipChains,
    /** Hardly a network is known, and none is on its way. */
    isDown: lifiList.isError && !lifiChains,
    /** The networks Gas.zip serves did not come. */
    isGasZipDown: gasZipList.isError && !gasZipChains,
    /** All prices there are going to be are there, for these two networks. */
    isPriced: !(
      lifiList.isLoading ||
      gasZipList.isLoading ||
      topList.isLoading ||
      topList.isPlaceholderData
    ),
    /** Both lists have answered, so a pair nobody carries is known as one. */
    isReady: !(lifiList.isFetching || gasZipList.isLoading),
    lifiChainIds,
    /** Someone is about to type dollars: they are counted at today's price. */
    refreshPrices: () => {
      if (topList.isStale && !topList.isFetching && listedIds.length > 0) {
        void topList.refetch();
      }
    },
    /** Asks again for a list that did not come. */
    retry: () => {
      for (const list of [lifiList, gasZipList]) {
        if (list.isError) {
          void list.refetch();
        }
      }
    },
    tokensOf
  };
};

export default useBridgeLists;
