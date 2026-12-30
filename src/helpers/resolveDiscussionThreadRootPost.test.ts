import { describe, expect, it } from "vitest";
import { resolveDiscussionThreadRootPost } from "@/helpers/resolveDiscussionThreadRootPost";
import type { ReferencedPostFragment } from "@/indexer/generated";

const FEED_ADDRESS = "0x1111111111111111111111111111111111111111";

const referencedPost = (
  id: string,
  withAuthor = true
): ReferencedPostFragment =>
  ({
    __typename: "Post",
    author: withAuthor
      ? { __typename: "Account", address: FEED_ADDRESS }
      : undefined,
    feed: { __typename: "PostFeedInfo", address: FEED_ADDRESS },
    id,
    isDeleted: false,
    metadata: { __typename: "TextOnlyMetadata", content: "hello" },
    slug: `slug-${id}`,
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
    timestamp: "2024-01-01T00:00:00.000Z"
  }) as ReferencedPostFragment;

describe("resolveDiscussionThreadRootPost", () => {
  it("prefers commentOn when root only has monetization fields", () => {
    const root = referencedPost("98", false);
    const commentOnRoot = referencedPost("98");

    expect(
      resolveDiscussionThreadRootPost({
        commentOn: commentOnRoot,
        root
      })
    ).toEqual(commentOnRoot);
  });

  it("returns root from ancestor chain when it includes author", () => {
    const root = referencedPost("98");
    const comment = {
      ...referencedPost("101"),
      commentOn: root
    };

    expect(
      resolveDiscussionThreadRootPost({
        commentOn: comment,
        root
      })
    ).toEqual(root);
  });
});
