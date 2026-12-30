import type { ApolloClient } from "@apollo/client";
import { LENS_GLOBAL_GRAPH } from "@/data/constants";
import { ACCOUNTS_BULK_MAX_ADDRESSES } from "@/helpers/fetchAccountsByAddresses";
import {
  FollowStatusDocument,
  type FollowStatusQuery
} from "@/indexer/generated";

/** Whether the reader follows each account, by lowercase address. */
export const fetchFollowStatuses = async (
  apolloClient: ApolloClient<unknown>,
  addresses: readonly string[],
  viewerAddress?: string | null
): Promise<Map<string, boolean>> => {
  const statuses = new Map<string, boolean>();

  if (!viewerAddress) {
    return statuses;
  }

  const requests: Promise<{ data?: FollowStatusQuery }>[] = [];

  for (
    let offset = 0;
    offset < addresses.length;
    offset += ACCOUNTS_BULK_MAX_ADDRESSES
  ) {
    const pairs = addresses
      .slice(offset, offset + ACCOUNTS_BULK_MAX_ADDRESSES)
      .map((account) => ({
        account,
        follower: viewerAddress,
        graph: LENS_GLOBAL_GRAPH
      }));

    requests.push(
      apolloClient.query<FollowStatusQuery>({
        fetchPolicy: "network-only",
        query: FollowStatusDocument,
        variables: { request: { pairs } }
      })
    );
  }

  for (const { data } of await Promise.all(requests)) {
    for (const { account, isFollowing } of data?.followStatus ?? []) {
      statuses.set(
        String(account).toLowerCase(),
        isFollowing.onChain || isFollowing.optimistic
      );
    }
  }

  return statuses;
};
