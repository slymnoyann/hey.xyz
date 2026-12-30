import { useApolloClient } from "@apollo/client";
import { useQuery } from "@tanstack/react-query";
import { connectPinnedAccountsQuery } from "@/helpers/suggestedAccountsQueries";
import useIdleQueryStart from "@/hooks/useIdleQueryStart";
import type { AccountFragment } from "@/indexer/generated";

interface UseConnectPinnedAccountsOptions {
  enabled: boolean;
}

interface UseConnectPinnedAccountsResult {
  accounts: AccountFragment[];
  isLoading: boolean;
}

/**
 * The profiles the Connect page promises first. Fetched separately from the
 * premium-member list so a plan change can never reorder or hide them.
 */
const useConnectPinnedAccounts = ({
  enabled
}: UseConnectPinnedAccountsOptions): UseConnectPinnedAccountsResult => {
  const options = connectPinnedAccountsQuery(useApolloClient());
  const canRunQuery = useIdleQueryStart({
    enabled,
    queryKey: options.queryKey,
    timeoutMs: 1500
  });
  const query = useQuery({ ...options, enabled: canRunQuery });

  return {
    accounts: query.data ?? [],
    isLoading: enabled && query.isPending
  };
};

export default useConnectPinnedAccounts;
