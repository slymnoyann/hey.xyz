import { describe, expect, it } from "vitest";
import { keepFirstAdjacentDuplicateContentPosts } from "@/helpers/collapseAdjacentDuplicateAuthorPosts";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

const AUTHOR_A = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const AUTHOR_B = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

const textPost = (
  id: string,
  content: string,
  authorAddress = AUTHOR_A
): AnyPostFragment =>
  ({
    __typename: "Post",
    author: { __typename: "Account", address: authorAddress },
    id,
    metadata: { __typename: "TextOnlyMetadata", content }
  }) as PostFragment as AnyPostFragment;

describe("keepFirstAdjacentDuplicateContentPosts", () => {
  it("keeps only the first of consecutive same-author duplicate content", () => {
    const first = textPost("1", "GM everyone https://buckyr.xyz/join?ref=1");
    const second = textPost("2", "GM everyone https://buckyr.xyz/join?ref=1");
    const third = textPost("3", "GM everyone https://buckyr.xyz/join?ref=1");
    const other = textPost("4", "Different update");

    expect(
      keepFirstAdjacentDuplicateContentPosts([first, second, third, other]).map(
        (post) => post.id
      )
    ).toEqual(["1", "4"]);
  });

  it("keeps the same content again after a different post", () => {
    const first = textPost("1", "same copy");
    const other = textPost("2", "interrupt");
    const later = textPost("3", "same copy");

    expect(
      keepFirstAdjacentDuplicateContentPosts([first, other, later]).map(
        (post) => post.id
      )
    ).toEqual(["1", "2", "3"]);
  });

  it("does not collapse the same content from a different author", () => {
    const first = textPost("1", "shared gm", AUTHOR_A);
    const second = textPost("2", "shared gm", AUTHOR_B);

    expect(
      keepFirstAdjacentDuplicateContentPosts([first, second]).map(
        (post) => post.id
      )
    ).toEqual(["1", "2"]);
  });
});
