import { describe, expect, it } from "vitest";
import { orderHomeFeedTabs } from "@/helpers/homeGroupFeedTab";

describe("orderHomeFeedTabs", () => {
  it("puts All posts left of Discover for guests", () => {
    expect(
      orderHomeFeedTabs({
        allPosts: "all",
        discover: "discover",
        following: null,
        groups: ["g1"],
        isLoggedIn: false
      })
    ).toEqual(["all", "discover", "g1"]);
  });

  it("puts Discover in the middle for signed-in accounts", () => {
    expect(
      orderHomeFeedTabs({
        allPosts: "all",
        discover: "discover",
        following: "following",
        groups: ["g1", "g2"],
        isLoggedIn: true
      })
    ).toEqual(["following", "discover", "all", "g1", "g2"]);
  });
});
