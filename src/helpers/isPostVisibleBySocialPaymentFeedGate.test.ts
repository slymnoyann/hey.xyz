import { describe, expect, it } from "vitest";
import { isPostVisibleBySocialPaymentFeedGate } from "@/helpers/isPostVisibleBySocialPaymentFeedGate";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

const FEED_ADDRESS = "0x1111111111111111111111111111111111111111";

const basePost = (overrides: Partial<PostFragment> = {}): PostFragment =>
  ({
    __typename: "Post",
    author: { __typename: "Account", address: FEED_ADDRESS },
    feed: { __typename: "PostFeedInfo", address: FEED_ADDRESS },
    id: "100",
    metadata: { __typename: "TextOnlyMetadata", content: "hello" },
    operations: null,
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

describe("isPostVisibleBySocialPaymentFeedGate", () => {
  it("shows posts without fee gate context", () => {
    const post = basePost({ feed: null });

    expect(isPostVisibleBySocialPaymentFeedGate(post)).toBe(true);
  });

  it("shows unpaid legacy posts when logged in", () => {
    const post = basePost({
      operations: {
        __typename: "LoggedInPostOperations",
        hasBookmarked: false,
        hasDownvoted: false,
        hasExecutedSocialPaymentAction: false,
        hasUpvoted: false
      } as PostFragment["operations"]
    });

    expect(isPostVisibleBySocialPaymentFeedGate(post)).toBe(true);
  });

  it("shows the viewer's own unpaid comment", () => {
    const comment = basePost({
      author: {
        __typename: "Account",
        address: "0x2222222222222222222222222222222222222222"
      },
      commentOn: { __typename: "Post", id: "99" },
      id: "101"
    });

    expect(
      isPostVisibleBySocialPaymentFeedGate(comment, {
        viewerAddress: "0x2222222222222222222222222222222222222222"
      })
    ).toBe(true);
  });

  it("shows reposts without post rule on repostOf", () => {
    const repost = {
      __typename: "Repost",
      author: { __typename: "Account", address: FEED_ADDRESS },
      id: "200",
      isDeleted: false,
      repostOf: basePost(),
      slug: "200",
      timestamp: "2024-01-01T00:00:00.000Z"
    } as AnyPostFragment;

    expect(isPostVisibleBySocialPaymentFeedGate(repost)).toBe(true);
  });
});
