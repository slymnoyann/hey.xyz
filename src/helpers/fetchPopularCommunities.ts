import type { ApolloClient } from "@apollo/client";
import { POPULAR_COMMUNITY_ADDRESSES } from "@/data/popularCommunities";
import { fetchSuggestedGroups } from "@/helpers/fetchSuggestedGroups";
import { queryTogether } from "@/helpers/queryTogether";
import {
  type GroupFragment,
  GroupStatsDocument,
  type GroupStatsQuery
} from "@/indexer/generated";

export interface PopularCommunityRow {
  address: string;
  group: GroupFragment | null;
  memberCount: number | null;
}

export const fetchPopularCommunities = async (
  apolloClient: ApolloClient<unknown>,
  addresses: readonly string[] = POPULAR_COMMUNITY_ADDRESSES
): Promise<PopularCommunityRow[]> => {
  // Member counts do not depend on the group rows: read both at once so the
  // card waits for one round trip instead of two back to back.
  const [groups, stats] = await Promise.all([
    fetchSuggestedGroups(apolloClient, addresses),
    queryTogether<GroupStatsQuery["groupStats"]>(
      apolloClient,
      GroupStatsDocument,
      addresses.map((group) => ({ group }))
    )
  ]);
  const groupsByAddress = new Map(
    groups.map((group) => [group.address.toLowerCase(), group])
  );

  return addresses.map((address, index) => ({
    address,
    group: groupsByAddress.get(address.toLowerCase()) ?? null,
    memberCount: stats[index]?.totalMembers ?? null
  }));
};
