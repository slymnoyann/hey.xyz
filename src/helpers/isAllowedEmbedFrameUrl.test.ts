import { describe, expect, it } from "vitest";
import { isAllowedEmbedFrameUrl } from "@/helpers/isAllowedEmbedFrameUrl";

describe("isAllowedEmbedFrameUrl", () => {
  it("allows known embed hosts", () => {
    expect(isAllowedEmbedFrameUrl("https://www.youtube.com/embed/abc")).toBe(
      true
    );
    expect(
      isAllowedEmbedFrameUrl("https://platform.twitter.com/embed/tweet.html")
    ).toBe(true);
  });

  it("rejects hey origins and arbitrary sites", () => {
    expect(isAllowedEmbedFrameUrl("https://hey.xyz/embed/posts/abc")).toBe(
      false
    );
    expect(isAllowedEmbedFrameUrl("https://evil.example/frame")).toBe(false);
  });

  it("rejects non-http urls", () => {
    expect(isAllowedEmbedFrameUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedEmbedFrameUrl("data:text/html,hi")).toBe(false);
  });
});
