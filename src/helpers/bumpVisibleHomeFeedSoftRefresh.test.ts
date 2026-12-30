import { describe, expect, it } from "vitest";
import { HomeFeedType } from "@/data/enums";
import { bumpVisibleHomeFeedSoftRefresh } from "@/helpers/bumpVisibleHomeFeedSoftRefresh";
import { HOME_PINNED_ALL_POSTS_ID } from "@/helpers/homeGroupFeedTab";
import {
  groupFeedVirtuaCacheKey,
  HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY
} from "@/helpers/navigation/captureVisibleFeedAnchor";
import { homeFeedManualRefreshStore } from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import {
  getPinnedHomeTabIsRefreshing,
  getPinnedHomeTabRefreshEpoch
} from "@/store/non-persisted/home/usePinnedHomeTabRefreshStore";

describe("bumpVisibleHomeFeedSoftRefresh", () => {
  it("bumps the built-in Following epoch, not a pinned key", () => {
    const before =
      homeFeedManualRefreshStore.getState().softRefreshEpoch[
        HomeFeedType.FOLLOWING
      ];
    const pinnedBefore = getPinnedHomeTabRefreshEpoch(
      HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY
    );

    bumpVisibleHomeFeedSoftRefresh({
      activeGroupAddress: null,
      feedType: HomeFeedType.FOLLOWING
    });

    expect(
      homeFeedManualRefreshStore.getState().softRefreshEpoch[
        HomeFeedType.FOLLOWING
      ]
    ).toBe(before + 1);
    expect(
      getPinnedHomeTabRefreshEpoch(HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY)
    ).toBe(pinnedBefore);
  });

  it("bumps pinned All Posts instead of For You", () => {
    const forYouBefore =
      homeFeedManualRefreshStore.getState().softRefreshEpoch[
        HomeFeedType.ALL_POSTS
      ];
    const pinnedBefore = getPinnedHomeTabRefreshEpoch(
      HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY
    );

    bumpVisibleHomeFeedSoftRefresh({
      activeGroupAddress: HOME_PINNED_ALL_POSTS_ID,
      feedType: HomeFeedType.ALL_POSTS
    });

    expect(
      homeFeedManualRefreshStore.getState().softRefreshEpoch[
        HomeFeedType.ALL_POSTS
      ]
    ).toBe(forYouBefore);
    expect(
      getPinnedHomeTabRefreshEpoch(HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY)
    ).toBe(pinnedBefore + 1);
    expect(
      getPinnedHomeTabIsRefreshing(HOME_PINNED_ALL_POSTS_VIRTUA_CACHE_KEY)
    ).toBe(true);
  });

  it("bumps the community GroupFeed key from the pinned feed address", () => {
    const cacheKey = groupFeedVirtuaCacheKey("0xFeed");
    const before = getPinnedHomeTabRefreshEpoch(cacheKey);

    bumpVisibleHomeFeedSoftRefresh({
      activeGroupAddress: "0xabc",
      feedType: HomeFeedType.ALL_POSTS,
      groupFeedAddress: "0xFeed"
    });

    expect(getPinnedHomeTabRefreshEpoch(cacheKey)).toBe(before + 1);
  });

  it("does nothing when a community tab has no feed address", () => {
    const forYouBefore =
      homeFeedManualRefreshStore.getState().softRefreshEpoch[
        HomeFeedType.ALL_POSTS
      ];

    bumpVisibleHomeFeedSoftRefresh({
      activeGroupAddress: "0xabc",
      feedType: HomeFeedType.ALL_POSTS
    });

    expect(
      homeFeedManualRefreshStore.getState().softRefreshEpoch[
        HomeFeedType.ALL_POSTS
      ]
    ).toBe(forYouBefore);
  });
});
