import type { ApolloClient } from "@apollo/client";
import { queryOptions } from "@tanstack/react-query";
import { SUGGESTED_GROUP_ADDRESSES } from "@/data/suggestedGroups";
import { fetchPopularCommunities } from "@/helpers/fetchPopularCommunities";

const COMMUNITY_GROUPS_STALE_MS = 300_000;

/** The community directory's list, shared by the page and its prefetch. */
export const communityGroupsQuery = (
  apolloClient: ApolloClient<unknown>,
  accountAddress: string | undefined
) =>
  queryOptions({
    queryFn: () =>
      fetchPopularCommunities(apolloClient, SUGGESTED_GROUP_ADDRESSES),
    // Account in the key so membership (`operations.isMember`) refetches after login.
    queryKey: [
      "communityGroups",
      "v2",
      accountAddress?.toLowerCase() ?? "guest",
      ...SUGGESTED_GROUP_ADDRESSES
    ],
    staleTime: COMMUNITY_GROUPS_STALE_MS
  });
