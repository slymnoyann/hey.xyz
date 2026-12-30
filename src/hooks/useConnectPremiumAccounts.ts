import { useApolloClient } from "@apollo/client";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { ConnectPremiumPage } from "@/helpers/fetchConnectPremiumAccounts";
import { connectPremiumAccountsQuery } from "@/helpers/suggestedAccountsQueries";
import useIdleQueryStart from "@/hooks/useIdleQueryStart";

interface UseConnectPremiumAccountsOptions {
  enabled: boolean;
  viewerAddress?: string | null;
}

interface UseConnectPremiumAccountsResult {
  error: Error | null;
  /** Lower plans are left to load. */
  hasMore: boolean;
  /** Nothing to show yet; a refresh keeps the list on screen. */
  isLoading: boolean;
  isLoadingMore: boolean;
  loadMore: () => void;
  pages: readonly ConnectPremiumPage[];
}

const NO_PAGES: readonly ConnectPremiumPage[] = [];

const useConnectPremiumAccounts = ({
  enabled,
  viewerAddress
}: UseConnectPremiumAccountsOptions): UseConnectPremiumAccountsResult => {
  const options = connectPremiumAccountsQuery(useApolloClient(), viewerAddress);
  const canRunQuery = useIdleQueryStart({
    enabled,
    queryKey: options.queryKey,
    timeoutMs: 1500
  });
  const query = useInfiniteQuery({ ...options, enabled: canRunQuery });

  return {
    error: query.error,
    hasMore: query.hasNextPage,
    isLoading: enabled && query.isPending,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: query.fetchNextPage,
    pages: query.data?.pages ?? NO_PAGES
  };
};

export default useConnectPremiumAccounts;
