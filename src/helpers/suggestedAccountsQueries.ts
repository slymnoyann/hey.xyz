import type { ApolloClient } from "@apollo/client";
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { CONNECT_TIER_ORDER } from "@/helpers/connectSuggestions";
import { fetchConnectPinnedAccounts } from "@/helpers/fetchConnectPinnedAccounts";
import {
  type ConnectPremiumPage,
  fetchConnectPremiumTier
} from "@/helpers/fetchConnectPremiumAccounts";

const SUGGESTED_ACCOUNTS_STALE_MS = 300_000;

/**
 * The paid members of the Connect list, a page per plan in the list's order.
 * Shared by the page and its prefetch.
 */
export const connectPremiumAccountsQuery = (
  apolloClient: ApolloClient<unknown>,
  viewerAddress?: string | null
) =>
  infiniteQueryOptions({
    getNextPageParam: (
      _lastPage: ConnectPremiumPage,
      _pages: ConnectPremiumPage[],
      index: number
    ) => (index + 1 < CONNECT_TIER_ORDER.length ? index + 1 : undefined),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      fetchConnectPremiumTier(
        apolloClient,
        CONNECT_TIER_ORDER[pageParam] ?? CONNECT_TIER_ORDER[0],
        viewerAddress
      ),
    queryKey: ["connectPremiumAccounts", viewerAddress ?? "anonymous"],
    staleTime: SUGGESTED_ACCOUNTS_STALE_MS
  });

/** The app's own profiles, first on the Connect page and in an empty search. */
export const connectPinnedAccountsQuery = (
  apolloClient: ApolloClient<object>
) =>
  queryOptions({
    queryFn: () => fetchConnectPinnedAccounts(apolloClient),
    queryKey: ["connectPinnedAccounts"],
    staleTime: SUGGESTED_ACCOUNTS_STALE_MS
  });
