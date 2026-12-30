import type { ApolloClient } from "@apollo/client";
import {
  readHighlightsGroupMembership,
  rememberHighlightsGroupMembership
} from "@/helpers/highlightsGroupMembershipCache";
import { queryTogether } from "@/helpers/queryTogether";
import { gql } from "@/indexer/lazyGql";

const GROUP_ADDRESS = /^0x[0-9a-fA-F]{40}$/;

interface GroupMembershipRow {
  address?: string | null;
  operations?: { isMember?: boolean | null } | null;
}

const GroupMembershipDocument = gql`
  query HighlightsGroupMembership($request: GroupRequest!) {
    group(request: $request) {
      address
      operations {
        isMember
      }
    }
  }
`;

/** One request for the groups already on screen. Failures stay uncached. */
export const fetchHighlightsGroupMembership = async (
  client: ApolloClient<object>,
  addresses: readonly string[]
): Promise<void> => {
  const pending = addresses.filter(
    (address) =>
      GROUP_ADDRESS.test(address) &&
      readHighlightsGroupMembership(address) === undefined
  );

  if (pending.length === 0) {
    return;
  }

  // The painted list keeps its follow-only order when this fails; a later
  // refresh can retry.
  const rows = await queryTogether<GroupMembershipRow>(
    client,
    GroupMembershipDocument,
    pending.map((group) => ({ group })),
    "network-only"
  );

  for (const [index, address] of pending.entries()) {
    const row = rows[index];

    if (row) {
      rememberHighlightsGroupMembership(
        typeof row.address === "string" ? row.address : address,
        row.operations?.isMember === true
      );
    }
  }
};
