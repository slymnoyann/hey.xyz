import { describe, expect, it } from "vitest";
import { HomeFeedType } from "@/data/enums";
import {
  shouldPreserveFeedScrollOnSoftRefresh,
  shouldPreserveHomeFeedSoftRefreshScroll
} from "@/helpers/clearHomeFeedTabSoftRefreshCaches";

describe("shouldPreserveHomeFeedSoftRefreshScroll", () => {
  it("does not preserve For You scroll so new posts stay at the top", () => {
    expect(
      shouldPreserveHomeFeedSoftRefreshScroll(HomeFeedType.ALL_POSTS)
    ).toBe(false);
    expect(
      shouldPreserveHomeFeedSoftRefreshScroll(HomeFeedType.ALL_POSTS, true)
    ).toBe(false);
  });

  it("preserves Following and Highlights unless opted out", () => {
    expect(
      shouldPreserveHomeFeedSoftRefreshScroll(HomeFeedType.FOLLOWING)
    ).toBe(true);
    expect(
      shouldPreserveHomeFeedSoftRefreshScroll(HomeFeedType.HIGHLIGHTS, false)
    ).toBe(false);
    expect(shouldPreserveFeedScrollOnSoftRefresh()).toBe(true);
  });
});
