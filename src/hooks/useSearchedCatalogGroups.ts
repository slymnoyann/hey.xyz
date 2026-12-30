import { useApolloClient } from "@apollo/client";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { fetchSuggestedGroups } from "@/helpers/fetchSuggestedGroups";
import { findCatalogGroupAddresses } from "@/helpers/search/searchResultRanking";
import { useLocale } from "@/hooks/useLocale";
import type { GroupFragment } from "@/indexer/generated";

interface UseSearchedCatalogGroupsResult {
  /** Best match first; known at once, before the communities themselves. */
  addresses: string[];
  groups: GroupFragment[] | undefined;
}

/**
 * The app's own communities the words may mean, in the reader's language or in
 * English. They are usually in the cache already (sidebar, carousel), so this
 * asks for nothing in most sessions.
 */
const useSearchedCatalogGroups = (
  query: string
): UseSearchedCatalogGroupsResult => {
  const { locale } = useLocale();
  const apolloClient = useApolloClient();
  const addresses = useMemo(
    () => findCatalogGroupAddresses(query, locale),
    [locale, query]
  );
  const { data: groups } = useQuery({
    enabled: addresses.length > 0,
    queryFn: () => fetchSuggestedGroups(apolloClient, addresses),
    queryKey: ["searchCatalogGroups", ...addresses],
    staleTime: 300_000
  });

  return { addresses, groups };
};

export default useSearchedCatalogGroups;
