import type { ApolloClient } from "@apollo/client";
import {
  type GroupFragment,
  GroupsDocument,
  GroupsOrderBy,
  type GroupsQuery,
  type GroupsRequest,
  PageSize
} from "@/indexer/generated";

const MAX_GROUP_PAGES = 20;

/** Paginate membership groups and collect unique feed addresses. */
export const fetchJoinedGroupFeedAddresses = async (
  client: ApolloClient<unknown>,
  accountAddress: string
): Promise<string[]> => {
  const addresses: string[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;

  for (let page = 0; page < MAX_GROUP_PAGES; page += 1) {
    const request: GroupsRequest = {
      filter: { member: accountAddress },
      orderBy: GroupsOrderBy.LatestFirst,
      pageSize: PageSize.Ten,
      ...(cursor ? { cursor } : {})
    };

    const { data } = await client.query<GroupsQuery>({
      fetchPolicy: page === 0 ? "cache-first" : "network-only",
      query: GroupsDocument,
      variables: { request }
    });

    const groups = (data?.groups?.items ?? []) as GroupFragment[];

    for (const group of groups) {
      const feed = group.feed?.address?.toLowerCase();

      if (!feed || seen.has(feed)) {
        continue;
      }

      seen.add(feed);
      addresses.push(feed);
    }

    const next = data?.groups?.pageInfo?.next ?? null;

    if (!next || next === cursor) {
      break;
    }

    cursor = next;
  }

  return addresses;
};
