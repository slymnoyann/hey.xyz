import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import { CONTRACTS } from "@/data/contracts";
import {
  filterVisibleProfileFeedAnyPosts,
  shouldShowInHeyProfileFeed
} from "@/helpers/filterVisibleProfileFeed";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import { PostRuleType } from "@/indexer/generated";

const FEED_ADDRESS = "0x1111111111111111111111111111111111111111";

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

describe("shouldShowInHeyProfileFeed", () => {
  it("shows Hey app root posts regardless of social payment state", () => {
    const root = basePost({ id: "99" }) as AnyPostFragment;

    expect(shouldShowInHeyProfileFeed(root)).toBe(true);
  });

  it("shows Hey app comments without post rules", () => {
    const comment = basePost({
      commentOn: { __typename: "Post", id: "98" },
      id: "101",
      root: { __typename: "Post", id: "98" }
    }) as AnyPostFragment;

    expect(shouldShowInHeyProfileFeed(comment)).toBe(true);
  });

  it("shows Hey app reposts without post rules on repostOf", () => {
    const repost = {
      __typename: "Repost",
      app: heyApp(),
      author: { __typename: "Account", address: FEED_ADDRESS },
      id: "200",
      repostOf: basePost({ id: "99" })
    } as AnyPostFragment;

    expect(shouldShowInHeyProfileFeed(repost)).toBe(true);
  });

  it("hides posts not published from Hey app", () => {
    const root = basePost({
      app: {
        __typename: "EvmAddress",
        address: "0x9999999999999999999999999999999999999999"
      },
      id: "99"
    }) as AnyPostFragment;

    expect(shouldShowInHeyProfileFeed(root)).toBe(false);
  });

  it("hides V2-era originals without a V2 rule from the profile feed", () => {
    const v1Rule = {
      __typename: "PostRule" as const,
      address: CONTRACTS.socialPaymentPostRuleV1,
      id: CONTRACTS.socialPaymentPostRuleV1,
      type: PostRuleType.Unknown
    };
    const afterV2 = basePost({
      id: "v1-new",
      rules: { anyOf: [], required: [v1Rule] },
      timestamp: "2026-08-30T13:21:00.000Z"
    }) as AnyPostFragment;

    expect(shouldShowInHeyProfileFeed(afterV2)).toBe(false);
  });

  it("hides V2-era originals that omit the V2 post rule", () => {
    const unpaid = basePost({
      id: "unpaid-new",
      timestamp: "2026-08-30T13:21:00.000Z"
    }) as AnyPostFragment;

    expect(shouldShowInHeyProfileFeed(unpaid)).toBe(false);
  });
});

describe("filterVisibleProfileFeedAnyPosts", () => {
  it("hides deleted posts", () => {
    const root = basePost({
      id: "99",
      isDeleted: true
    }) as AnyPostFragment;

    expect(filterVisibleProfileFeedAnyPosts([root])).toEqual([]);
  });

  it("hides posts from blocked authors", () => {
    const root = basePost({
      author: {
        __typename: "Account",
        address: FEED_ADDRESS,
        operations: {
          __typename: "LoggedInAccountOperations",
          hasBlockedMe: true,
          isBlockedByMe: false
        }
      },
      id: "99"
    }) as AnyPostFragment;

    expect(filterVisibleProfileFeedAnyPosts([root])).toEqual([]);
  });
});
