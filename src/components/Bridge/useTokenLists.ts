import {
  type UseQueryResult,
  useQueries,
  useQuery
} from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import {
  everyTokensQuery,
  mainTokensQuery,
  networkTokensQuery,
  searchTokensQuery,
  walletTokensQuery
} from "@/helpers/bridge/tokenLists";
import type { LifiChain, LifiToken } from "@/helpers/lifi/types";

/** A letter alone is in nearly every name. */
const SHORTEST_SEARCH = 2;

const addressOf = ({ address }: LifiToken): string => address.toLowerCase();

/**
 * A longer list goes on where the short one ends: what is on screen stays in its
 * place, whatever has been traded in between.
 */
const continued = (short: LifiToken[], long: LifiToken[]): LifiToken[] => {
  const newer = new Map(long.map((token) => [addressOf(token), token]));
  const shown = new Set(short.map(addressOf));

  return [
    ...short.map((token) => newer.get(addressOf(token)) ?? token),
    ...long.filter((token) => !shown.has(addressOf(token)))
  ];
};

/** By the network each is of, which a network with no tokens does not say. */
const combineLists = (results: UseQueryResult<LifiToken[]>[]) => ({
  isLoading: results.some(({ isLoading }) => isLoading),
  lists: new Map(
    results.flatMap(({ data }) => (data?.[0] ? [[data[0].chainId, data]] : []))
  )
});

/**
 * The tokens of every network, most traded first. All networks come in two
 * answers, which are there before the picker opens; the one that is looked at,
 * and those with something on them, go on from there. A search reaches all that
 * LI.FI knows.
 */
const useTokenLists = ({
  account,
  chainId,
  chains,
  heldOn,
  isCoinOnly,
  lifiChainIds,
  search
}: {
  account: string | null;
  /** The network that is looked at, or null for all of them. */
  chainId: number | null;
  chains: readonly LifiChain[];
  /** Where the wallet has something, so that more of it may be found there. */
  heldOn: readonly number[];
  isCoinOnly: boolean;
  lifiChainIds: ReadonlySet<number>;
  /** What to look for beyond the lists. */
  search: { chainId: number | null; text: string };
}) => {
  const main = useQuery(mainTokensQuery(lifiChainIds));
  const every = useQuery(everyTokensQuery);
  const isOnLifi = chainId !== null && lifiChainIds.has(chainId);
  const longIds = [
    ...new Set(chainId === null ? heldOn : [chainId, ...heldOn])
  ].filter((id) => lifiChainIds.has(id) && !isCoinOnly);
  const long = useQueries({
    combine: combineLists,
    queries: longIds.map((id) => networkTokensQuery(id))
  });
  const wallet = useQuery({
    ...walletTokensQuery(account ?? ""),
    enabled: account !== null && !isCoinOnly
  });
  const isSearching = !isCoinOnly && search.text.length >= SHORTEST_SEARCH;
  const found = useQuery({
    ...searchTokensQuery(search.text, search.chainId),
    enabled:
      isSearching &&
      (search.chainId === null || lifiChainIds.has(search.chainId))
  });

  const lists = useMemo(
    () =>
      new Map(
        chains.map(({ id, nativeToken }): [number, LifiToken[]] => {
          const short = main.data?.[id] ?? every.data?.[id] ?? [];
          const further = long.lists.get(id);
          const listed = further ? continued(short, further) : short;

          if (!nativeToken) {
            return [id, isCoinOnly ? [] : listed];
          }

          const address = addressOf(nativeToken);
          const coin =
            listed.find((token) => addressOf(token) === address) ?? nativeToken;

          return [
            id,
            isCoinOnly
              ? [coin]
              : [
                  coin,
                  ...listed.filter((token) => addressOf(token) !== address)
                ]
          ];
        })
      ),
    [chains, every.data, isCoinOnly, long.lists, main.data]
  );

  return {
    /** Of one network or all, by what is being looked for. */
    found: isSearching ? found.data : undefined,
    isFinding: isSearching && found.isFetching,
    /** The network's list has come, so it can be asked about all at once. */
    isListed: useCallback(
      (id: number): boolean =>
        isCoinOnly ||
        !lifiChainIds.has(id) ||
        Boolean(main.data?.[id] || every.data || every.isError),
      [every.data, every.isError, isCoinOnly, lifiChainIds, main.data]
    ),
    /** Nothing but the networks' own coins is known so far. */
    isLoading:
      !isCoinOnly &&
      (chainId === null
        ? main.isPending
        : isOnLifi &&
          !(
            main.data?.[chainId] ||
            every.data?.[chainId] ||
            long.lists.has(chainId)
          ) &&
          (main.isPending || long.isLoading)),
    /** What LI.FI has seen in the wallet, by network. */
    seen: wallet.data,
    tokensOf: useCallback(
      (id: number): LifiToken[] => lists.get(id) ?? [],
      [lists]
    )
  };
};

export default useTokenLists;
