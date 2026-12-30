import type { ApolloClient } from "@apollo/client";
import { SUGGESTED_GROUP_ADDRESSES } from "@/data/suggestedGroups";
import { queryTogether } from "@/helpers/queryTogether";
import { GroupDocument, type GroupFragment } from "@/indexer/generated";

/** The communities that still exist, in the order asked for. */
export const fetchSuggestedGroups = async (
  apolloClient: ApolloClient<unknown>,
  addresses: readonly string[] = SUGGESTED_GROUP_ADDRESSES
): Promise<GroupFragment[]> => {
  const groups = await queryTogether<GroupFragment>(
    apolloClient,
    GroupDocument,
    addresses.map((group) => ({ group }))
  );

  return groups.filter((group): group is GroupFragment => Boolean(group));
};
