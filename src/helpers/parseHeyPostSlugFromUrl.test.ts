import { describe, expect, it } from "vitest";
import {
  heyPostSlugFromLink,
  parseHeyPostSlugFromUrl
} from "@/helpers/parseHeyPostSlugFromUrl";

describe("parseHeyPostSlugFromUrl", () => {
  it("parses hey.xyz post urls", () => {
    expect(
      parseHeyPostSlugFromUrl("https://hey.xyz/posts/2ypt6example0000004")
    ).toBe("2ypt6example0000004");
    expect(
      parseHeyPostSlugFromUrl("https://www.hey.xyz/posts/abc123/quotes?foo=1")
    ).toBe("abc123");
  });

  it("accepts bare slugs and localhost urls", () => {
    expect(parseHeyPostSlugFromUrl("2ypt6example0000004")).toBe(
      "2ypt6example0000004"
    );
    expect(
      parseHeyPostSlugFromUrl("http://localhost:4783/posts/localslug")
    ).toBe("localslug");
  });

  it("reads a slug only from a post path", () => {
    expect(heyPostSlugFromLink("https://hey.xyz/posts/abc123")).toBe("abc123");
    expect(heyPostSlugFromLink("abc123")).toBeNull();
  });

  it("returns null for empty or non-hey urls", () => {
    expect(parseHeyPostSlugFromUrl("")).toBeNull();
    expect(parseHeyPostSlugFromUrl("https://example.com/posts/abc")).toBeNull();
    expect(parseHeyPostSlugFromUrl("not a url")).toBeNull();
  });
});
