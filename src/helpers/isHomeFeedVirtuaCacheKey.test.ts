import { describe, expect, it } from "vitest";
import { GroupProfileFeedType } from "@/data/enums";
import { isHomeFeedVirtuaCacheKey } from "@/helpers/isHomeFeedVirtuaCacheKey";
import { groupFeedVirtuaCacheKey } from "@/helpers/navigation/captureVisibleFeedAnchor";

describe("isHomeFeedVirtuaCacheKey", () => {
  it("covers built-in home tabs and pinned All Posts", () => {
    expect(isHomeFeedVirtuaCacheKey("home-feed-following-sg")).toBe(true);
    expect(
      isHomeFeedVirtuaCacheKey("window-feed:home-pinned-all-posts-v2")
    ).toBe(true);
  });

  it("does not treat community GroupFeed keys as home feeds", () => {
    const groupKey = groupFeedVirtuaCacheKey(
      "0xfeed",
      GroupProfileFeedType.Feed
    );

    expect(isHomeFeedVirtuaCacheKey(groupKey)).toBe(false);
  });
});
