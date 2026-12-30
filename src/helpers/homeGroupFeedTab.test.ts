import { describe, expect, it } from "vitest";
import {
  composeHomePinnedFeedTabs,
  formatPinnedGroupTabLabel,
  HOME_PINNED_ALL_POSTS_ID,
  isHomePinnedAllPostsId,
  parseHomeGroupTabType,
  toHomeGroupTabType
} from "@/helpers/homeGroupFeedTab";

describe("homeGroupFeedTab", () => {
  it("parses group addresses and the All Posts pin", () => {
    expect(parseHomeGroupTabType("group:0xAbc")).toBe("0xabc");
    expect(
      parseHomeGroupTabType(toHomeGroupTabType(HOME_PINNED_ALL_POSTS_ID))
    ).toBe(HOME_PINNED_ALL_POSTS_ID);
    expect(parseHomeGroupTabType("group:hey")).toBeNull();
    expect(parseHomeGroupTabType("ALL_POSTS")).toBeNull();
  });

  it("title-cases all-caps pinned group names", () => {
    expect(formatPinnedGroupTabLabel("HEY")).toBe("Hey");
    expect(formatPinnedGroupTabLabel("HEY TOKEN")).toBe("Hey Token");
    expect(formatPinnedGroupTabLabel("Hey")).toBe("Hey");
    expect(formatPinnedGroupTabLabel("iPhone")).toBe("iPhone");
    expect(formatPinnedGroupTabLabel("  HEY  ")).toBe("Hey");
  });

  it("recognizes the All Posts pin id", () => {
    expect(isHomePinnedAllPostsId("all-posts")).toBe(true);
    expect(isHomePinnedAllPostsId("ALL-POSTS")).toBe(true);
    expect(isHomePinnedAllPostsId("0xabc")).toBe(false);
  });

  it("prepends All Posts when that feed is pinned", () => {
    const groups = [{ address: "0x1", feedAddress: "0xf", name: "HEY" }];

    expect(
      composeHomePinnedFeedTabs(groups, {
        allPostsName: "All Posts",
        isAllPostsPinned: false
      })
    ).toEqual([
      { address: "0x1", feedAddress: "0xf", kind: "group", name: "HEY" }
    ]);

    expect(
      composeHomePinnedFeedTabs(groups, {
        allPostsName: "All Posts",
        isAllPostsPinned: true
      })
    ).toEqual([
      {
        address: HOME_PINNED_ALL_POSTS_ID,
        feedAddress: HOME_PINNED_ALL_POSTS_ID,
        kind: "all-posts",
        name: "All Posts"
      },
      { address: "0x1", feedAddress: "0xf", kind: "group", name: "HEY" }
    ]);
  });
});
