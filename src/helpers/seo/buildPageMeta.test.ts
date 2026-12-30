import { describe, expect, it } from "vitest";
import { DEFAULT_AVATAR, DEFAULT_OG_IMAGE } from "@/data/constants";
import {
  buildLlmsTxtUrl,
  buildMarkdownAlternateUrl,
  buildOembedDiscoveryUrl,
  buildPostVideoEmbedUrl,
  hasMarkdownAlternate,
  hasSensitiveContentWarning,
  htmlPathToMarkdownPath,
  resolveAccountOgImage,
  resolveTwitterCard,
  stripMarkdownExtensionFromPath
} from "./buildPageMeta";

describe("hasSensitiveContentWarning", () => {
  it("detects NSFW and sensitive labels", () => {
    expect(hasSensitiveContentWarning("NSFW")).toBe(true);
    expect(hasSensitiveContentWarning("SENSITIVE")).toBe(true);
    expect(hasSensitiveContentWarning("SPOILER")).toBe(true);
    expect(hasSensitiveContentWarning("NONE")).toBe(false);
    expect(hasSensitiveContentWarning(null)).toBe(false);
  });
});

describe("resolveTwitterCard", () => {
  it("uses summary when there is no content media", () => {
    expect(resolveTwitterCard(DEFAULT_OG_IMAGE, false)).toBe("summary");
  });

  it("uses summary_large_image for real content media", () => {
    expect(resolveTwitterCard("https://example.com/photo.jpg", true)).toBe(
      "summary_large_image"
    );
  });
});

describe("buildPostVideoEmbedUrl", () => {
  it("builds an embed player URL from a post slug", () => {
    expect(buildPostVideoEmbedUrl("vid")).toMatch(/\/embed\/posts\/vid$/);
  });

  it("returns undefined without a slug", () => {
    expect(buildPostVideoEmbedUrl("")).toBeUndefined();
    expect(buildPostVideoEmbedUrl(null)).toBeUndefined();
  });
});

describe("resolveAccountOgImage", () => {
  it("uses the profile photo, not the cover, for link previews", () => {
    const image = resolveAccountOgImage({
      metadata: {
        picture: "https://ik.imagekit.io/lens/avatar.png"
      }
    });

    expect(image).toContain("avatar.png");
    expect(image).toContain("tr:w-1000,h-1000");
  });

  it("falls back to the default avatar without a photo", () => {
    expect(resolveAccountOgImage({ metadata: {} })).toBe(DEFAULT_AVATAR);
  });
});

describe("buildOembedDiscoveryUrl", () => {
  it("builds a discovery URL for a canonical page", () => {
    expect(buildOembedDiscoveryUrl("https://hey.xyz/posts/abc")).toContain(
      "/oembed?format=json&url="
    );
    expect(buildOembedDiscoveryUrl("https://hey.xyz/posts/abc")).toContain(
      encodeURIComponent("https://hey.xyz/posts/abc")
    );
  });
});

describe("markdown alternate paths", () => {
  it("maps HTML paths to .md URLs", () => {
    expect(htmlPathToMarkdownPath("/")).toBe("/index.md");
    expect(htmlPathToMarkdownPath("/how-it-works")).toBe("/how-it-works.md");
    expect(stripMarkdownExtensionFromPath("/how-it-works.html.md")).toBe(
      "/how-it-works"
    );
    expect(buildMarkdownAlternateUrl("/terms")).toMatch(/\/terms\.md$/);
    expect(buildLlmsTxtUrl()).toMatch(/\/llms\.txt$/);
  });

  it("only advertises markdown for public SSR routes", () => {
    expect(hasMarkdownAlternate("/how-it-works")).toBe(true);
    expect(hasMarkdownAlternate("/posts/abc123")).toBe(true);
    expect(hasMarkdownAlternate("/u/lens")).toBe(true);
    expect(hasMarkdownAlternate("/settings")).toBe(false);
  });
});
