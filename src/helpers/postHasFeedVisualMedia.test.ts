import { describe, expect, it } from "vitest";
import {
  postHasFeedVisualMedia,
  postUsesTallFeedCardPlaceholder
} from "@/helpers/postHasFeedVisualMedia";
import type { AnyPostFragment } from "@/indexer/generated";

const asPost = (value: object): AnyPostFragment => value as AnyPostFragment;

const textPostWithUrl = asPost({
  __typename: "Post",
  metadata: {
    __typename: "TextOnlyMetadata",
    content: "📰 https://www.nytimes.com/2026/09/10/ai-elections"
  }
});

const textOnlyPost = asPost({
  __typename: "Post",
  metadata: {
    __typename: "TextOnlyMetadata",
    content: "just a thought"
  }
});

describe("postHasFeedVisualMedia", () => {
  it("is false for text and link-only posts", () => {
    expect(postHasFeedVisualMedia(textPostWithUrl)).toBe(false);
    expect(postHasFeedVisualMedia(textOnlyPost)).toBe(false);
  });

  it("is true for image posts", () => {
    expect(
      postHasFeedVisualMedia(
        asPost({
          metadata: {
            __typename: "ImageMetadata",
            image: { item: "https://ik.imagekit.io/x.jpg" }
          }
        })
      )
    ).toBe(true);
  });
});

describe("postUsesTallFeedCardPlaceholder", () => {
  it("uses the tall placeholder for OG link cards", () => {
    expect(postUsesTallFeedCardPlaceholder(textPostWithUrl)).toBe(true);
    expect(postUsesTallFeedCardPlaceholder(textOnlyPost)).toBe(false);
  });

  it("uses the tall placeholder for embeds", () => {
    expect(
      postUsesTallFeedCardPlaceholder(
        asPost({
          metadata: {
            __typename: "EmbedMetadata",
            embed: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
          }
        })
      )
    ).toBe(true);
  });
});
