import { useApolloClient } from "@apollo/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import type { PremiumTierValue } from "@/data/premium";
import { fetchAccountsByAddresses } from "@/helpers/fetchAccountsByAddresses";
import {
  filterRealAccountMatches,
  foldAccountQuery
} from "@/helpers/search/rankAccountSearch";
import usePremiumMemberTiers, {
  premiumMemberTiersQueryOptions
} from "@/hooks/usePremiumMemberTiers";
import {
  type AccountFragment,
  AccountsOrderBy,
  PageSize,
  useAccountsQuery
} from "@/indexer/generated";

const PREMIUM_ACCOUNT_INDEX_STALE_MS = 10 * 60 * 1000;
/** Most premium members added from the local index for one query. */
const PREMIUM_MATCH_LIMIT = 10;
/** Most popular accounts added from Lens' score order for one query. */
const POPULAR_MATCH_LIMIT = 20;

export interface AccountSearchExtras {
  /** Real matches Lens' best-match page may have missed, best first. */
  extras: AccountFragment[];
  /** Higher is more popular: rank in Lens' account-score order. */
  popularityOf: (address: string) => number;
  tierOf: (address: string) => PremiumTierValue;
}

/**
 * What every account search adds to Lens' best-match page:
 *
 * - the same query in Lens' account-score order, so the accounts people
 *   actually use rank above empty look-alikes;
 * - premium members whose handle or display name matches, from a local index
 *   of every member (about 600, read once when a search starts), since Lens
 *   never searches display names and may leave a member off its first page.
 */
const useAccountSearchExtras = (
  query: string,
  enabled = true
): AccountSearchExtras => {
  const apolloClient = useApolloClient();
  const queryClient = useQueryClient();
  const searchText = query.trim().replace(/^@+/, "");
  const isActive = enabled && foldAccountQuery(searchText) !== "";
  const tierOf = usePremiumMemberTiers(enabled);

  const { data: premiumAccounts } = useQuery({
    enabled: isActive,
    queryFn: async () => {
      const tiers = await queryClient.ensureQueryData(
        premiumMemberTiersQueryOptions
      );

      return fetchAccountsByAddresses(apolloClient, [...tiers.keys()]);
    },
    queryKey: ["premiumAccountIndex"],
    staleTime: PREMIUM_ACCOUNT_INDEX_STALE_MS
  });

  const { data: popularData, previousData: previousPopularData } =
    useAccountsQuery({
      fetchPolicy: "cache-first",
      skip: !isActive,
      variables: {
        request: {
          filter: { searchBy: { localNameQuery: searchText } },
          orderBy: AccountsOrderBy.AccountScore,
          pageSize: PageSize.Fifty
        }
      }
    });

  const popular = (popularData ?? previousPopularData)?.accounts?.items as
    | AccountFragment[]
    | undefined;

  const popularRank = useMemo(() => {
    const ranks = new Map<string, number>();
    const items = popular ?? [];

    for (const [index, account] of items.entries()) {
      ranks.set(account.address.toLowerCase(), items.length - index);
    }

    return ranks;
  }, [popular]);

  const extras = useMemo(() => {
    if (!isActive) {
      return [];
    }

    return [
      ...filterRealAccountMatches(popular ?? [], searchText).slice(
        0,
        POPULAR_MATCH_LIMIT
      ),
      ...filterRealAccountMatches(premiumAccounts ?? [], searchText)
        .sort((left, right) => tierOf(right.address) - tierOf(left.address))
        .slice(0, PREMIUM_MATCH_LIMIT)
    ];
  }, [isActive, popular, premiumAccounts, searchText, tierOf]);

  const popularityOf = useCallback(
    (address: string) => popularRank.get(address.toLowerCase()) ?? 0,
    [popularRank]
  );

  return { extras, popularityOf, tierOf };
};

export default useAccountSearchExtras;
