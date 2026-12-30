import type { ApolloClient } from "@apollo/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PremiumTier } from "@/data/premium";
import { fetchConnectPremiumTier } from "@/helpers/fetchConnectPremiumAccounts";

const MEMBERS = [
  { address: "0xA1", tier: PremiumTier.ENTERPRISE },
  { address: "0xA2", tier: PremiumTier.ENTERPRISE },
  { address: "0xB1", tier: PremiumTier.BASIC }
];
const askedFor: string[][] = [];

vi.mock("@/helpers/supabase/fetchActivePremiumMembers", () => ({
  fetchAllActivePremiumMembers: async () => MEMBERS
}));
vi.mock("@/helpers/ensureLeaderboardExclusionsLoaded", () => ({
  ensureLeaderboardExclusionsLoaded: async () => undefined
}));
vi.mock("@/helpers/fetchConnectFollowerCounts", () => ({
  fetchConnectFollowerCounts: async (addresses: string[]) => {
    askedFor.push(addresses);
    return new Map([["0xa1", 7]]);
  }
}));

const apolloClient = {
  query: vi.fn(async ({ variables }) =>
    variables.request.pairs
      ? {
          data: {
            followStatus: variables.request.pairs.map(
              ({ account }: { account: string }) => ({
                account,
                isFollowing: { onChain: account === "0xA2", optimistic: false }
              })
            )
          }
        }
      : {
          data: {
            accountsBulk: variables.request.addresses.map(
              (address: string) => ({ address })
            )
          }
        }
  )
} as unknown as ApolloClient<unknown>;

describe("fetchConnectPremiumTier", () => {
  beforeEach(() => {
    askedFor.length = 0;
  });

  it("reads the members of one plan only", async () => {
    const page = await fetchConnectPremiumTier(
      apolloClient,
      PremiumTier.ENTERPRISE,
      "0xviewer"
    );

    expect(askedFor).toEqual([["0xA1", "0xA2"]]);
    expect(page.members.map((member) => member.followerCount)).toEqual([7, 0]);
    expect(page.followed).toEqual(["0xa2"]);
  });

  it("asks a guest's list for no follow status", async () => {
    const page = await fetchConnectPremiumTier(apolloClient, PremiumTier.BASIC);

    expect(page.members).toHaveLength(1);
    expect(page.followed).toEqual([]);
  });

  it("answers an empty plan without a request", async () => {
    const page = await fetchConnectPremiumTier(apolloClient, PremiumTier.PRO);

    expect(page).toEqual({ followed: [], members: [] });
    expect(askedFor).toEqual([]);
  });
});
