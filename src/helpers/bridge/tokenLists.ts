import { queryOptions } from "@tanstack/react-query";
import { fetchLifiTokens } from "@/helpers/lifi/api";
import { fetchOpenTokens, fetchOpenWallet } from "@/helpers/lifi/openLists";
import type { LifiToken } from "@/helpers/lifi/types";

export type TokenLists = Record<number, LifiToken[]>;

/** The networks nearly everything is held and traded on, busiest first. */
const MAIN_CHAIN_IDS = [
  8453, 1, 42161, 56, 10, 137, 4663, 5042, 43114, 999, 143, 146, 59144
];
/** These stand in for all of them where LI.FI cannot be reached directly. */
const FIRST_CHAIN_IDS = MAIN_CHAIN_IDS.slice(0, 7);
const MAIN_TOKENS = 60;
const OTHER_TOKENS = 20;
const NETWORK_TOKENS = 250;
const SEARCH_TOKENS = 8;
/** LI.FI's CDN has a new price every four minutes, so asking more is in vain. */
const LIST_AGE_MS = 2 * 60_000;
const WALLET_AGE_MS = 5 * 60_000;

/** The most traded tokens of the busiest networks. */
export const mainTokensQuery = (lifiChainIds: ReadonlySet<number>) => {
  const chainIds = MAIN_CHAIN_IDS.filter((id) => lifiChainIds.has(id));

  return queryOptions({
    enabled: chainIds.length > 0,
    queryFn: (): Promise<TokenLists> =>
      fetchOpenTokens({ chainIds, limit: MAIN_TOKENS }).catch(() =>
        fetchLifiTokens(
          FIRST_CHAIN_IDS.filter((id) => lifiChainIds.has(id)),
          MAIN_TOKENS
        )
      ),
    queryKey: ["lifi", "tokens", "main", chainIds.join(",")],
    staleTime: LIST_AGE_MS
  });
};

/** The most traded tokens of every network there is, in one answer. */
export const everyTokensQuery = queryOptions({
  queryFn: (): Promise<TokenLists> => fetchOpenTokens({ limit: OTHER_TOKENS }),
  queryKey: ["lifi", "tokens", "every"],
  staleTime: LIST_AGE_MS
});

/** A long list of one network, for looking around on it. */
export const networkTokensQuery = (chainId: number) =>
  queryOptions({
    queryFn: async (): Promise<LifiToken[]> =>
      (await fetchLifiTokens([chainId], NETWORK_TOKENS))[chainId],
    queryKey: ["lifi", "tokens", "network", chainId],
    staleTime: LIST_AGE_MS
  });

/** Whatever goes by this name or address, on one network or all of them. */
export const searchTokensQuery = (typed: string, chainId: number | null) =>
  queryOptions({
    queryFn: (): Promise<TokenLists> =>
      fetchOpenTokens({
        ...(chainId === null ? {} : { chainIds: [chainId] }),
        limit: chainId === null ? SEARCH_TOKENS : SEARCH_TOKENS * 3,
        search: typed
      }),
    queryKey: ["lifi", "tokens", "search", chainId, typed],
    retry: false,
    staleTime: LIST_AGE_MS
  });

/** What LI.FI has seen in a wallet, to ask the networks about. */
export const walletTokensQuery = (account: string) =>
  queryOptions({
    queryFn: () => fetchOpenWallet(account),
    queryKey: ["lifi", "tokens", "wallet", account.toLowerCase()],
    retry: false,
    staleTime: WALLET_AGE_MS
  });
