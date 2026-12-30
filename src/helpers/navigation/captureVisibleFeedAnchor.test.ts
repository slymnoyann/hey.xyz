import { describe, expect, it } from "vitest";
import { GroupProfileFeedType, HomeFeedType } from "@/data/enums";
import { buildHomeFeedCacheKey } from "@/helpers/homeFeedCacheKey";
import { HOME_PINNED_ALL_POSTS_ID } from "@/helpers/homeGroupFeedTab";
import {
  groupFeedVirtuaCacheKey,
  HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY,
  homeTabVirtuaCacheKey,
  readVisibleFeedAnchorFromColumn,
  resolveHomeFeedVirtuaCacheKey
} from "@/helpers/navigation/captureVisibleFeedAnchor";

describe("homeTabVirtuaCacheKey", () => {
  it("matches HomePostFeed kind keys so pop restore reads the painted list", () => {
    expect(homeTabVirtuaCacheKey(HomeFeedType.ALL_POSTS)).toBe(
      buildHomeFeedCacheKey("for-you")
    );
    expect(homeTabVirtuaCacheKey(HomeFeedType.FOLLOWING)).toBe(
      buildHomeFeedCacheKey("following-sg")
    );
    expect(homeTabVirtuaCacheKey(HomeFeedType.HIGHLIGHTS)).toBe(
      buildHomeFeedCacheKey("highlights-sg")
    );
  });
});

describe("resolveHomeFeedVirtuaCacheKey", () => {
  it("keeps built-in tabs on their HomePostFeed keys", () => {
    expect(
      resolveHomeFeedVirtuaCacheKey({
        activeGroupAddress: null,
        feedType: HomeFeedType.FOLLOWING
      })
    ).toBe(buildHomeFeedCacheKey("following-sg"));
  });

  it("uses the pinned All Posts list, not For You", () => {
    expect(
      resolveHomeFeedVirtuaCacheKey({
        activeGroupAddress: HOME_PINNED_ALL_POSTS_ID,
        feedType: HomeFeedType.HIGHLIGHTS
      })
    ).toBe(HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY);
  });

  it("uses the community GroupFeed key from the pinned feed address", () => {
    expect(
      resolveHomeFeedVirtuaCacheKey({
        activeGroupAddress: "0xabc",
        feedType: HomeFeedType.ALL_POSTS,
        groupFeedAddress: "0xFeed"
      })
    ).toBe(groupFeedVirtuaCacheKey("0xFeed", GroupProfileFeedType.Feed));
  });

  it("stays idle when a community tab is selected without a feed address", () => {
    expect(
      resolveHomeFeedVirtuaCacheKey({
        activeGroupAddress: "0xabc",
        feedType: HomeFeedType.ALL_POSTS
      })
    ).toBeNull();
  });
});

describe("readVisibleFeedAnchorFromColumn", () => {
  it("finds the topmost visible post in O(log N) rect reads on deep feeds", () => {
    let rectCalls = 0;
    const stickyHeight = 56;
    const itemHeight = 200;
    const scrollOffset = 140 * itemHeight + 40;
    const posts = Array.from({ length: 200 }, (_, index) => {
      const top = index * itemHeight - scrollOffset;
      const bottom = top + itemHeight;

      return {
        getAttribute: (name: string) =>
          name === "data-feed-post-id" ? `post-${index}` : null,
        getBoundingClientRect: () => {
          rectCalls += 1;
          return { bottom, height: itemHeight, top };
        }
      };
    });

    const stickyBar = {
      getBoundingClientRect: () => ({
        bottom: stickyHeight,
        height: stickyHeight,
        top: 0
      }),
      offsetHeight: stickyHeight
    };

    const columnEl = {
      getBoundingClientRect: () => ({ bottom: 800, height: 800, top: 0 }),
      querySelectorAll: (selector: string) =>
        selector === "[data-sticky-feed-bar]" ? [stickyBar] : posts
    } as unknown as HTMLElement;

    const anchor = readVisibleFeedAnchorFromColumn(columnEl);

    // Post 140 spans [-40, 160], so bottom (160) > stickyHeight (56) and
    // topOffset = -40 - 56 = -96.
    expect(anchor).toEqual({ postId: "post-140", topOffsetPx: -96 });
    expect(rectCalls).toBeLessThan(25);
  });
});
