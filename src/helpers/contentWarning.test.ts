import { describe, expect, it } from "vitest";
import {
  getMetadataContentWarning,
  getPostContentWarning,
  hasSensitiveContentWarning,
  shouldGatePostContentWarning
} from "@/helpers/contentWarning";
import { ContentWarning } from "@/indexer/generated";

describe("hasSensitiveContentWarning", () => {
  it("detects NSFW and sensitive labels", () => {
    expect(hasSensitiveContentWarning("NSFW")).toBe(true);
    expect(hasSensitiveContentWarning("SENSITIVE")).toBe(true);
    expect(hasSensitiveContentWarning("SPOILER")).toBe(true);
    expect(hasSensitiveContentWarning("NONE")).toBe(false);
    expect(hasSensitiveContentWarning(null)).toBe(false);
  });
});

describe("getMetadataContentWarning", () => {
  it("returns a known warning", () => {
    expect(
      getMetadataContentWarning({ contentWarning: ContentWarning.Nsfw })
    ).toBe(ContentWarning.Nsfw);
  });

  it("ignores unknown values", () => {
    expect(
      getMetadataContentWarning({
        contentWarning: "NONE" as ContentWarning
      })
    ).toBeNull();
  });
});

describe("getPostContentWarning", () => {
  it("reads the inner post on a repost", () => {
    expect(
      getPostContentWarning({
        __typename: "Repost",
        metadata: { contentWarning: null },
        repostOf: { metadata: { contentWarning: ContentWarning.Spoiler } }
      })
    ).toBe(ContentWarning.Spoiler);
  });
});

describe("shouldGatePostContentWarning", () => {
  it("skips the author's own post", () => {
    expect(
      shouldGatePostContentWarning({
        post: {
          __typename: "Post",
          author: { address: "0xabc" },
          metadata: { contentWarning: ContentWarning.Nsfw }
        },
        viewerAddress: "0xAbC"
      })
    ).toBeNull();
  });

  it("gates other people's warned posts", () => {
    expect(
      shouldGatePostContentWarning({
        post: {
          __typename: "Post",
          author: { address: "0xabc" },
          metadata: { contentWarning: ContentWarning.Sensitive }
        },
        viewerAddress: "0xdef"
      })
    ).toBe(ContentWarning.Sensitive);
  });
});
