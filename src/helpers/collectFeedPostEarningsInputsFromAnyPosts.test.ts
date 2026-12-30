import { describe, expect, it } from "vitest";
import {
  collectFeedPostEarningsInputsFromAnyPosts,
  fingerprintFeedPostEarningsInputs
} from "@/helpers/collectFeedPostEarningsInputsFromAnyPosts";
import { feedPostPairKey } from "@/helpers/socialPaymentFeeOnChainReads";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

const FEED_ADDRESS = "0x1111111111111111111111111111111111111111";
const AUTHOR_ADDRESS = "0x2222222222222222222222222222222222222222";

const basePost = (overrides: Partial<PostFragment> = {}): PostFragment =>
  ({
    __typename: "Post",
    author: { __typename: "Account", address: AUTHOR_ADDRESS },
    feed: { __typename: "PostFeedInfo", address: FEED_ADDRESS },
    id: "100",
    metadata: { __typename: "TextOnlyMetadata", content: "hello" },
    timestamp: "2026-01-01T00:00:00.000Z",
    ...overrides
  }) as PostFragment;

describe("collectFeedPostEarningsInputsFromAnyPosts", () => {
  it("collects only Post typename entries with valid feed addresses", () => {
    const post = basePost({ id: "42" }) as AnyPostFragment;
    const repost = {
      __typename: "Repost",
      author: { address: AUTHOR_ADDRESS },
      id: "99"
    } as AnyPostFragment;

    const inputs = collectFeedPostEarningsInputsFromAnyPosts([post, repost]);

    expect(inputs).toHaveLength(1);
    expect(inputs[0]?.postId).toBe(42n);
    expect(inputs[0]?.feedAddress).toBe(FEED_ADDRESS);
    expect(inputs[0]?.authorAddress).toBe(AUTHOR_ADDRESS);
  });

  it("dedupes duplicate pair keys", () => {
    const post = basePost({ id: "42" }) as AnyPostFragment;

    const inputs = collectFeedPostEarningsInputsFromAnyPosts([post, post]);

    expect(inputs).toHaveLength(1);
  });

  it("fingerprints inputs in stable pair-key order", () => {
    const left = basePost({ id: "2" }) as AnyPostFragment;
    const right = basePost({ id: "1" }) as AnyPostFragment;

    const leftFirst = fingerprintFeedPostEarningsInputs(
      collectFeedPostEarningsInputsFromAnyPosts([left, right])
    );
    const rightFirst = fingerprintFeedPostEarningsInputs(
      collectFeedPostEarningsInputsFromAnyPosts([right, left])
    );

    expect(leftFirst).toBe(rightFirst);
    expect(leftFirst).toContain("2:");
  });
});

describe("feedPostPairKey", () => {
  it("matches collected feed input pair keys", () => {
    const post = basePost({ id: "77" }) as AnyPostFragment;
    const [input] = collectFeedPostEarningsInputsFromAnyPosts([post]);

    expect(feedPostPairKey(input.feedAddress, input.postId)).toBe(
      feedPostPairKey(FEED_ADDRESS, 77n)
    );
  });
});
