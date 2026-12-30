import { useApolloClient } from "@apollo/client";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { SUGGESTED_GROUP_ADDRESSES } from "@/data/suggestedGroups";
import { fetchSuggestedGroups } from "@/helpers/fetchSuggestedGroups";
import type { GroupFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const SUGGESTED_GROUPS_STALE_MS = 300_000;

interface SuggestedGroupListItem {
  address: string;
  group: GroupFragment | null;
}

interface UseSuggestedGroupsOptions {
  enabled?: boolean;
}

interface UseSuggestedGroupsResult {
  isLoading: boolean;
  items: SuggestedGroupListItem[];
  refetch: () => void;
}

const useSuggestedGroups = ({
  enabled = true
}: UseSuggestedGroupsOptions = {}): UseSuggestedGroupsResult => {
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const accountKey = currentAccount?.address?.toLowerCase() ?? "guest";

  const query = useQuery({
    enabled,
    queryFn: () =>
      fetchSuggestedGroups(apolloClient, SUGGESTED_GROUP_ADDRESSES),
    // Account in the key so membership (`operations.isMember`) refetches after login.
    queryKey: [
      "suggestedGroups",
      "v4",
      accountKey,
      ...SUGGESTED_GROUP_ADDRESSES
    ],
    staleTime: SUGGESTED_GROUPS_STALE_MS
  });

  const groupsByAddress = useMemo(() => {
    const map = new Map<string, GroupFragment>();

    for (const group of query.data ?? []) {
      map.set(group.address.toLowerCase(), group);
    }

    return map;
  }, [query.data]);

  const items = useMemo(
    () =>
      SUGGESTED_GROUP_ADDRESSES.map((address) => ({
        address,
        group: groupsByAddress.get(address.toLowerCase()) ?? null
      })),
    [groupsByAddress]
  );

  const { refetch: refetchQuery } = query;
  const refetch = useCallback(() => {
    void refetchQuery();
  }, [refetchQuery]);

  return {
    isLoading: enabled && query.isPending,
    items,
    refetch
  };
};

export default useSuggestedGroups;
