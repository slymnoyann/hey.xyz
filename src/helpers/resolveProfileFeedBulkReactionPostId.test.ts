import { describe, expect, it } from "vitest";
import { resolveProfileFeedBulkReactionPostId } from "@/helpers/resolveProfileFeedBulkReactionPostId";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

describe("resolveProfileFeedBulkReactionPostId", () => {
  it("returns repostOf id for repost rows", () => {
    const target = {
      __typename: "Post",
      id: "99"
    } as PostFragment;
    const repost = {
      __typename: "Repost",
      id: "200",
      repostOf: target
    } as AnyPostFragment;

    expect(resolveProfileFeedBulkReactionPostId(repost)).toBe("99");
  });

  it("returns post id for root posts", () => {
    const post = {
      __typename: "Post",
      id: "101"
    } as AnyPostFragment;

    expect(resolveProfileFeedBulkReactionPostId(post)).toBe("101");
  });
});
