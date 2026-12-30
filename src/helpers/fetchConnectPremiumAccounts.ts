import type { ApolloClient } from "@apollo/client";
import { isConnectExcludedAddress } from "@/data/leaderboardExcludedAddresses";
import type { PremiumTier, PremiumTierValue } from "@/data/premium";
import { ensureLeaderboardExclusionsLoaded } from "@/helpers/ensureLeaderboardExclusionsLoaded";
import { fetchAccountsByAddresses } from "@/helpers/fetchAccountsByAddresses";
import { fetchConnectFollowerCounts } from "@/helpers/fetchConnectFollowerCounts";
import { fetchFollowStatuses } from "@/helpers/fetchFollowStatuses";
import {
  type ActivePremiumMemberRow,
  fetchAllActivePremiumMembers
} from "@/helpers/supabase/fetchActivePremiumMembers";
import type { AccountFragment } from "@/indexer/generated";

/** A paid plan. `NONE` is not a membership, so it never reaches a suggestion. */
export type ConnectPremiumMemberTier = Exclude<
  PremiumTierValue,
  typeof PremiumTier.NONE
>;

export interface ConnectPremiumMember {
  account: AccountFragment;
  /** Global-graph followers. Missing stats sort as zero and keep arrival order. */
  followerCount: number;
  tier: ConnectPremiumMemberTier;
}

export interface ConnectPremiumPage {
  /** Lowercase addresses the reader already follows. */
  followed: string[];
  members: ConnectPremiumMember[];
}

const isVisibleConnectMember = (member: ActivePremiumMemberRow): boolean =>
  !isConnectExcludedAddress(member.address);

/**
 * The row source is the paginated premium-member reader, so the candidate set is
 * the whole member base and grows with it. Earlier versions asked for a fixed
 * number of rows, which is a silent failure: a cap spent on the higher tiers
 * leaves the lower ones invisible, and no error says so. Anything that limits
 * the list belongs in the UI, not in the query.
 */
const readVisiblePremiumMembers = async () => {
  const [memberRows] = await Promise.all([
    fetchAllActivePremiumMembers(),
    ensureLeaderboardExclusionsLoaded()
  ]);

  return memberRows.filter(isVisibleConnectMember);
};

/**
 * The active members of one paid plan as Connect suggestions. Plan by plan: all
 * of them at once was a third of a megabyte, up and down, on a phone whose
 * reader sees the first few of the highest plan.
 */
export const fetchConnectPremiumTier = async (
  apolloClient: ApolloClient<unknown>,
  tier: ConnectPremiumMemberTier,
  viewerAddress?: string | null
): Promise<ConnectPremiumPage> => {
  const addresses = (await readVisiblePremiumMembers())
    .filter((member) => member.tier === tier)
    .map((member) => member.address);

  if (addresses.length === 0) {
    return { followed: [], members: [] };
  }

  const [accounts, followerCounts, followStatuses] = await Promise.all([
    fetchAccountsByAddresses(apolloClient, addresses),
    fetchConnectFollowerCounts(addresses),
    // A row too many is better than no list.
    fetchFollowStatuses(apolloClient, addresses, viewerAddress).catch(
      () => new Map<string, boolean>()
    )
  ]);

  return {
    followed: [...followStatuses]
      .filter(([, isFollowed]) => isFollowed)
      .map(([address]) => address),
    members: accounts.map((account) => ({
      account,
      followerCount: followerCounts.get(account.address.toLowerCase()) ?? 0,
      tier
    }))
  };
};
