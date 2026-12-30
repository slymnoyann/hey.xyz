import { afterEach, describe, expect, it } from "vitest";
import {
  isConnectExcludedAddress,
  isCreatorRewardsExcludedAddress,
  isFullyExcludedAddress,
  isHpLeaderboardExcludedAddress,
  isLeaderboardExcludedAddress
} from "@/data/leaderboardExcludedAddresses";
import {
  applyLeaderboardExcludedAccounts,
  resetLeaderboardExcludedAccounts
} from "@/helpers/leaderboardExclusionSnapshot";

const TRUDY = "0x1002000000000000000000000000000000000002";
const HEY = "0x915f7e5b047d5f967bfe2f34e183369578dc9eb6";
const MALLORY = "0x1003000000000000000000000000000000000003";

afterEach(() => {
  resetLeaderboardExcludedAccounts();
});

describe("leaderboard exclusion scopes", () => {
  it("excludes rewards-only accounts from creator awards, not All Posts", () => {
    applyLeaderboardExcludedAccounts([
      {
        address: TRUDY,
        excludeConnect: false,
        excludeHp: false,
        excludeRewards: true,
        localName: "trudy"
      }
    ]);

    expect(isCreatorRewardsExcludedAddress(TRUDY)).toBe(true);
    expect(isHpLeaderboardExcludedAddress(TRUDY)).toBe(false);
    expect(isConnectExcludedAddress(TRUDY)).toBe(false);
    expect(isFullyExcludedAddress(TRUDY)).toBe(false);
    expect(isLeaderboardExcludedAddress(TRUDY)).toBe(true);
  });

  it("excludes HP and GHO-only accounts from boards, not All Posts", () => {
    applyLeaderboardExcludedAccounts([
      {
        address: HEY,
        excludeConnect: false,
        excludeHp: true,
        excludeRewards: true,
        localName: "hey"
      }
    ]);

    expect(isCreatorRewardsExcludedAddress(HEY)).toBe(true);
    expect(isHpLeaderboardExcludedAddress(HEY)).toBe(true);
    expect(isConnectExcludedAddress(HEY)).toBe(false);
    expect(isFullyExcludedAddress(HEY)).toBe(false);
    expect(isLeaderboardExcludedAddress(HEY)).toBe(true);
  });

  it("fully excludes accounts with all scopes (or omitted flags) from All Posts", () => {
    applyLeaderboardExcludedAccounts([
      {
        address: MALLORY,
        localName: "mallory"
      }
    ]);

    expect(isCreatorRewardsExcludedAddress(MALLORY)).toBe(true);
    expect(isHpLeaderboardExcludedAddress(MALLORY)).toBe(true);
    expect(isConnectExcludedAddress(MALLORY)).toBe(true);
    expect(isFullyExcludedAddress(MALLORY)).toBe(true);
    expect(isLeaderboardExcludedAddress(MALLORY)).toBe(true);
  });
});
