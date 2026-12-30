import { describe, expect, it } from "vitest";
import {
  isPublicSidebarFresh,
  PUBLIC_SIDEBAR_TTL_MS,
  parsePublicSidebarBootstrap
} from "@/helpers/readPublicSidebarBootstrap";

describe("readPublicSidebarBootstrap", () => {
  it("keeps a payload inside the TTL and drops one past it", () => {
    const now = 1_700_000_000_000;
    const raw = JSON.stringify({
      fetchedAt: now - 1_000,
      platformStats: { postCount: 4, totalCount: 9 },
      popularCommunities: [
        {
          address: "0xabc",
          icon: "https://api.grove.storage/example",
          name: "Crypto"
        }
      ]
    });

    expect(parsePublicSidebarBootstrap(raw, now)?.platformStats).toEqual({
      postCount: 4,
      totalCount: 9
    });
    expect(
      parsePublicSidebarBootstrap(raw, now + PUBLIC_SIDEBAR_TTL_MS)
    ).toBeNull();
    expect(isPublicSidebarFresh(now - PUBLIC_SIDEBAR_TTL_MS, now)).toBe(false);
  });
});
