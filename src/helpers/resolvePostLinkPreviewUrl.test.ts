import { describe, expect, it } from "vitest";
import {
  resolveFeedItemLinkPreviewUrl,
  resolveFeedItemPostContent,
  resolvePostLinkPreviewUrl
} from "@/helpers/resolvePostLinkPreviewUrl";

const textPostWithUrl = {
  __typename: "Post",
  metadata: {
    __typename: "TextOnlyMetadata",
    content: "📰 https://www.esquire.com/style/sneakers/a123"
  }
};

describe("resolvePostLinkPreviewUrl", () => {
  it("extracts a single external url from text posts", () => {
    expect(resolvePostLinkPreviewUrl(textPostWithUrl)).toBe(
      "https://www.esquire.com/style/sneakers/a123"
    );
  });

  it("skips mint, embed, image, and video posts", () => {
    expect(
      resolvePostLinkPreviewUrl({
        metadata: { __typename: "MintMetadata", mintLink: "https://zora.co/x" }
      })
    ).toBeNull();
    expect(
      resolvePostLinkPreviewUrl({
        metadata: {
          __typename: "ImageMetadata",
          content: "https://esquire.com/a",
          image: { item: "https://ik.imagekit.io/x.jpg" }
        }
      })
    ).toBeNull();
    expect(
      resolvePostLinkPreviewUrl({
        metadata: {
          __typename: "VideoMetadata",
          content: "https://hey.xyz",
          video: { item: "https://media.example/clip.mp4" }
        }
      })
    ).toBeNull();
    expect(
      resolvePostLinkPreviewUrl({
        metadata: {
          __typename: "LivestreamMetadata",
          content: "https://hey.xyz",
          liveUrl: "https://livepeer.example/stream"
        }
      })
    ).toBeNull();
  });

  it("reads nested feed rows and repost targets", () => {
    expect(
      resolveFeedItemLinkPreviewUrl({ post: textPostWithUrl, variant: "post" })
    ).toBe("https://www.esquire.com/style/sneakers/a123");
    expect(
      resolvePostLinkPreviewUrl({
        __typename: "Repost",
        repostOf: textPostWithUrl
      })
    ).toBe("https://www.esquire.com/style/sneakers/a123");
  });
});

describe("resolveFeedItemPostContent", () => {
  const post = (content: string) => ({
    __typename: "Post",
    metadata: { __typename: "TextOnlyMetadata", content }
  });

  it("reads a plain post, a timeline row and a repost's original", () => {
    expect(resolveFeedItemPostContent(post("$NFLX up"))).toBe("$NFLX up");
    expect(
      resolveFeedItemPostContent({ timelineItem: { primary: post("gm") } })
    ).toBe("gm");
    expect(
      resolveFeedItemPostContent({
        __typename: "Repost",
        repostOf: post("original")
      })
    ).toBe("original");
  });

  it("returns null when there is no post", () => {
    expect(resolveFeedItemPostContent(null)).toBeNull();
    expect(resolveFeedItemPostContent({})).toBeNull();
  });
});
