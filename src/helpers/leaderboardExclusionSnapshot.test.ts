import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isFullyExcludedAddress,
  LEADERBOARD_EXCLUSION_SESSION_STORAGE_KEY,
  parseLeaderboardExcludedAccountsCache,
  persistLeaderboardExcludedAccountsToSession,
  resetLeaderboardExcludedAccounts,
  restoreLeaderboardExcludedAccountsFromSession
} from "@/helpers/leaderboardExclusionSnapshot";

const MALLORY = "0x1003000000000000000000000000000000000003";

const sessionStore = new Map<string, string>();

vi.stubGlobal("sessionStorage", {
  getItem: (key: string) => sessionStore.get(key) ?? null,
  removeItem: (key: string) => {
    sessionStore.delete(key);
  },
  setItem: (key: string, value: string) => {
    sessionStore.set(key, value);
  }
});

afterEach(() => {
  resetLeaderboardExcludedAccounts();
  sessionStore.clear();
});

describe("leaderboardExclusionSnapshot", () => {
  it("parses cached exclusion rows", () => {
    const accounts = parseLeaderboardExcludedAccountsCache(
      JSON.stringify([
        {
          address: MALLORY,
          excludeConnect: true,
          excludeHp: true,
          excludeRewards: true,
          localName: "mallory"
        }
      ])
    );

    expect(accounts).toEqual([
      {
        address: MALLORY,
        excludeConnect: true,
        excludeHp: true,
        excludeRewards: true,
        localName: "mallory"
      }
    ]);
  });

  it("restores a session snapshot so All Posts can filter before the next fetch", () => {
    persistLeaderboardExcludedAccountsToSession([
      { address: MALLORY, localName: "mallory" }
    ]);
    resetLeaderboardExcludedAccounts();

    expect(isFullyExcludedAddress(MALLORY)).toBe(false);
    expect(
      sessionStore.get(LEADERBOARD_EXCLUSION_SESSION_STORAGE_KEY)
    ).toBeTruthy();
    expect(restoreLeaderboardExcludedAccountsFromSession()).toBe(true);
    expect(isFullyExcludedAddress(MALLORY)).toBe(true);
  });
});
