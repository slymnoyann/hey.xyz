import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import { filterAllPostsFeedPosts } from "@/helpers/filterAllPostsFeedPosts";
import {
  applyLeaderboardExcludedAccounts,
  resetLeaderboardExcludedAccounts
} from "@/helpers/leaderboardExclusionSnapshot";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

const FEED_ADDRESS = "0x1111111111111111111111111111111111111111";
const MALLORY = "0x1003000000000000000000000000000000000003";
const HEY = "0x915f7e5b047d5f967bfe2f34e183369578dc9eb6";

const heyApp = () => ({
  __typename: "EvmAddress" as const,
  address: HEY_APP
});

const basePost = (overrides: Partial<PostFragment> = {}): PostFragment =>
  ({
    __typename: "Post",
    app: heyApp(),
    author: { __typename: "Account", address: FEED_ADDRESS },
    feed: { __typename: "PostFeedInfo", address: FEED_ADDRESS },
    id: "100",
    isDeleted: false,
    metadata: { __typename: "TextOnlyMetadata", content: "hello" },
    operations: {
      __typename: "LoggedInPostOperations",
      hasBookmarked: false,
      hasDownvoted: false,
      hasExecutedSocialPaymentAction: false,
      hasReported: false,
      hasUpvoted: false
    },
    rules: null,
    stats: {
      __typename: "PostStats",
      bookmarks: 0,
      collects: 0,
      comments: 0,
      downvotes: 0,
      quotes: 0,
      reposts: 0,
      tips: 0,
      upvotes: 0
    },
    ...overrides
  }) as PostFragment;

const PREMIUM_AUTHORS = new Set([
  FEED_ADDRESS.toLowerCase(),
  HEY.toLowerCase(),
  MALLORY.toLowerCase()
]);

const filterPosts = (
  posts: AnyPostFragment[],
  options?: Parameters<typeof filterAllPostsFeedPosts>[1]
) =>
  filterAllPostsFeedPosts(posts, {
    eligiblePremiumAuthors: PREMIUM_AUTHORS,
    requirePremiumAuthor: true,
    ...options
  });

describe("filterAllPostsFeedPosts", () => {
  beforeEach(() => {
    applyLeaderboardExcludedAccounts([
      { address: MALLORY, localName: "mallory" },
      {
        address: HEY,
        excludeConnect: false,
        excludeHp: true,
        excludeRewards: true,
        localName: "hey"
      }
    ]);
  });

  afterEach(() => {
    resetLeaderboardExcludedAccounts();
  });

  it("shows Hey app root posts from premium authors", () => {
    const root = basePost({ id: "99" }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([root]);
  });

  it("hides V2-era All Posts originals that omit the V2 post rule", () => {
    const root = basePost({
      id: "99",
      timestamp: "2026-08-30T13:21:00.000Z"
    }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([]);
  });

  it("hides posts from fully excluded All Posts authors", () => {
    const root = basePost({
      author: {
        __typename: "Account",
        address: MALLORY
      },
      id: "99"
    }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([]);
  });

  it("keeps posts from HP and GHO-only excluded authors", () => {
    const root = basePost({
      author: {
        __typename: "Account",
        address: HEY
      },
      id: "99"
    }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([root]);
  });

  it("hides posts not published from Hey app", () => {
    const root = basePost({
      app: {
        __typename: "EvmAddress",
        address: "0x9999999999999999999999999999999999999999"
      },
      id: "99"
    }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([]);
  });

  it("hides deleted Hey app posts", () => {
    const root = basePost({
      id: "99",
      isDeleted: true
    }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([]);
  });

  it("hides posts marked as not interested", () => {
    const root = basePost({
      id: "99",
      operations: {
        __typename: "LoggedInPostOperations",
        hasBookmarked: false,
        hasDownvoted: false,
        hasExecutedSocialPaymentAction: false,
        hasReported: false,
        hasUpvoted: false,
        isNotInterested: true
      }
    }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([]);
  });

  it("hides posts from muted authors", () => {
    const root = basePost({
      author: {
        __typename: "Account",
        address: FEED_ADDRESS,
        operations: {
          __typename: "LoggedInAccountOperations",
          hasBlockedMe: false,
          isBlockedByMe: false,
          isMutedByMe: true
        }
      },
      id: "99"
    }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([]);
  });

  it("keeps onchain GM posts in All posts", () => {
    const root = basePost({
      id: "99",
      metadata: { __typename: "TextOnlyMetadata", content: "gm:lens" }
    }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([root]);
  });

  it("keeps Chinese-language posts in All posts", () => {
    const root = basePost({
      id: "99",
      metadata: {
        __typename: "TextOnlyMetadata",
        content: "今天天气很好，我们一起去吃饭吧"
      }
    }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([root]);
  });

  it("keeps posts that mention a valid onchain GM command inside other text", () => {
    const root = basePost({
      id: "99",
      metadata: {
        __typename: "TextOnlyMetadata",
        content: "Good morning everyone gm:celo"
      }
    }) as AnyPostFragment;

    expect(filterPosts([root])).toEqual([root]);
  });

  it("keeps posts regardless of downvote dominance", () => {
    const visible = basePost({
      id: "1",
      stats: {
        __typename: "PostStats",
        bookmarks: 0,
        collects: 0,
        comments: 0,
        downvotes: 0,
        quotes: 0,
        reposts: 0,
        tips: 0,
        upvotes: 2
      }
    }) as AnyPostFragment;
    const downvoted = basePost({
      id: "2",
      metadata: { __typename: "TextOnlyMetadata", content: "other post" },
      stats: {
        __typename: "PostStats",
        bookmarks: 0,
        collects: 0,
        comments: 0,
        downvotes: 3,
        quotes: 0,
        reposts: 0,
        tips: 0,
        upvotes: 1
      }
    }) as AnyPostFragment;

    expect(filterPosts([visible, downvoted])).toEqual([visible, downvoted]);
  });

  it("keeps only the first of consecutive duplicate All posts content", () => {
    const first = basePost({
      id: "1",
      metadata: { __typename: "TextOnlyMetadata", content: "same drop copy" }
    }) as AnyPostFragment;
    const second = basePost({
      id: "2",
      metadata: { __typename: "TextOnlyMetadata", content: "same drop copy" }
    }) as AnyPostFragment;

    expect(filterPosts([first, second])).toEqual([first]);
  });

  it("hides posts from authors who are not active premium members", () => {
    const root = basePost({ id: "99" }) as AnyPostFragment;

    expect(
      filterPosts([root], {
        eligiblePremiumAuthors: new Set()
      })
    ).toEqual([]);
  });

  it("hides All Posts while premium membership is loading", () => {
    const root = basePost({ id: "99" }) as AnyPostFragment;

    expect(
      filterPosts([root], {
        premiumGatePending: true
      })
    ).toEqual([]);
  });
});
