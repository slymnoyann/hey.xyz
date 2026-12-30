import { describe, expect, it } from "vitest";
import { filterAnyPostsBySocialPaymentFee } from "@/helpers/filterAnyPostsBySocialPaymentFee";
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

describe("filterAnyPostsBySocialPaymentFee", () => {
  it("returns posts unchanged", () => {
    const comment = basePost({
      commentOn: { __typename: "Post", id: "99" },
      id: "101",
      root: { __typename: "Post", id: "99" }
    }) as AnyPostFragment;

    const root = basePost({ id: "99" }) as AnyPostFragment;

    expect(filterAnyPostsBySocialPaymentFee([comment, root])).toEqual([
      comment,
      root
    ]);
  });
});
