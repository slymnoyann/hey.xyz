import { describe, expect, it } from "vitest";
import {
  extractExternalUrls,
  extractFirstExternalUrl,
  firstHeyPostLink,
  resolveImageAttachmentUrl,
  resolveLinkPreviewUrl,
  shouldRevealComposerLink,
  stripHeyPostLink
} from "@/helpers/extractFirstExternalUrl";

describe("extractFirstExternalUrl", () => {
  it("returns null for sentence boundary false positives", () => {
    const content =
      "Choose the story of growth, courage, and execution.Your future is determined more by your decisions.";

    expect(extractFirstExternalUrl(content)).toBeNull();
  });

  it("extracts bare domains with lowercase tlds", () => {
    expect(extractFirstExternalUrl("Read more at coindesk.com/markets")).toBe(
      "https://coindesk.com/markets"
    );
  });

  it("accepts real tlds and rejects lookalike suffixes", () => {
    expect(extractExternalUrls("example.com.tr www.google.com a.co")).toEqual([
      "https://example.com.tr",
      "https://www.google.com",
      "https://a.co"
    ]);
    expect(extractExternalUrls("readme.md")).toEqual(["https://readme.md"]);
    expect(extractExternalUrls("ornek.xyzq test.js v1.2.3 abc.def")).toEqual(
      []
    );
  });

  it("keeps a turkish suffix off the link and ignores email hosts", () => {
    expect(extractFirstExternalUrl("google.com'a gir")).toBe(
      "https://google.com"
    );
    expect(extractFirstExternalUrl("yaz ali@gmail.com bana")).toBeNull();
    expect(extractFirstExternalUrl("bak google.com...")).toBe(
      "https://google.com"
    );
  });

  it("extracts explicit https urls", () => {
    expect(extractFirstExternalUrl("Visit https://hey.xyz/about")).toBe(
      "https://hey.xyz/about"
    );
  });
});

describe("extractExternalUrls", () => {
  it("returns all distinct external urls", () => {
    const content =
      "Read https://hey.xyz/about and also coindesk.com/markets for more";

    expect(extractExternalUrls(content)).toEqual([
      "https://hey.xyz/about",
      "https://coindesk.com/markets"
    ]);
  });

  it("dedupes repeated urls", () => {
    const content = "Visit https://hey.xyz and again https://hey.xyz";

    expect(extractExternalUrls(content)).toEqual(["https://hey.xyz"]);
  });
});

describe("resolveLinkPreviewUrl", () => {
  it("returns the first link when content has several", () => {
    const content =
      "Read https://hey.xyz/about and also coindesk.com/markets for more";

    expect(resolveLinkPreviewUrl(content)).toBe("https://hey.xyz/about");
  });

  it("skips a Hey post url and previews the next link", () => {
    expect(
      resolveLinkPreviewUrl(
        "https://hey.xyz/posts/abc123 and https://coindesk.com/markets"
      )
    ).toBe("https://coindesk.com/markets");
  });

  it("skips an image address and previews the next link", () => {
    expect(
      resolveLinkPreviewUrl(
        "https://cdn.example.com/photo.jpg then https://hey.xyz/about"
      )
    ).toBe("https://hey.xyz/about");
  });

  it("returns the single link when content has exactly one", () => {
    expect(resolveLinkPreviewUrl("Visit https://hey.xyz/about")).toBe(
      "https://hey.xyz/about"
    );
  });

  it("returns sharing link for link metadata posts", () => {
    expect(
      resolveLinkPreviewUrl(
        "Also see https://other.xyz",
        "https://primary.xyz/article"
      )
    ).toBe("https://primary.xyz/article");
  });

  it("ignores javascript sharing links", () => {
    expect(resolveLinkPreviewUrl("hello", "javascript:alert(1)")).toBeNull();
  });

  it("does not preview an image address or a private host", () => {
    expect(
      resolveLinkPreviewUrl("See https://cdn.example.com/photo.jpg")
    ).toBeNull();
    expect(resolveLinkPreviewUrl("See http://127.0.0.1/admin")).toBeNull();
    expect(resolveLinkPreviewUrl("See http://192.168.1.4/cam")).toBeNull();
  });
});

describe("firstHeyPostLink", () => {
  it("returns the first Hey post url and its slug", () => {
    expect(
      firstHeyPostLink(
        "see https://hey.xyz/posts/abc123 and https://coindesk.com/markets"
      )
    ).toEqual({
      slug: "abc123",
      url: "https://hey.xyz/posts/abc123"
    });
  });
});

describe("stripHeyPostLink", () => {
  it("removes the link and keeps the surrounding text", () => {
    expect(
      stripHeyPostLink(
        "look at this https://hey.xyz/posts/abc123 it is great",
        "https://hey.xyz/posts/abc123"
      )
    ).toBe("look at this it is great");
  });

  it("removes the protocol-less form too", () => {
    expect(
      stripHeyPostLink(
        "bak hey.xyz/posts/abc123",
        "https://hey.xyz/posts/abc123"
      )
    ).toBe("bak");
  });

  it("drops a markdown autolink without leaving an empty bracket pair", () => {
    expect(
      stripHeyPostLink(
        "look at this <https://hey.xyz/posts/abc123> today",
        "https://hey.xyz/posts/abc123"
      )
    ).toBe("look at this today");
  });

  it("keeps a longer slug intact", () => {
    expect(
      stripHeyPostLink(
        "https://hey.xyz/posts/abc123def",
        "https://hey.xyz/posts/abc123"
      )
    ).toBe("https://hey.xyz/posts/abc123def");
  });

  it("collapses the gap the removal leaves behind", () => {
    expect(
      stripHeyPostLink(
        "first\n\n\nhttps://hey.xyz/posts/abc123\n",
        "https://hey.xyz/posts/abc123"
      )
    ).toBe("first");
  });
});

describe("resolveImageAttachmentUrl", () => {
  it("returns the single image address", () => {
    expect(
      resolveImageAttachmentUrl("Look https://cdn.example.com/photo.webp")
    ).toBe("https://cdn.example.com/photo.webp");
  });

  it("ignores a private image host", () => {
    expect(
      resolveImageAttachmentUrl("Look http://10.0.0.5/photo.png")
    ).toBeNull();
  });
});

describe("shouldRevealComposerLink", () => {
  it("reveals a pasted link immediately", () => {
    expect(
      shouldRevealComposerLink({
        nextContent: "Read https://hey.xyz/about",
        previousContent: "",
        url: "https://hey.xyz/about"
      })
    ).toBe(true);
  });

  it("waits while the link is still being typed", () => {
    expect(
      shouldRevealComposerLink({
        nextContent: "https://hey.xyz/about",
        previousContent: "https://hey.xyz/abou",
        url: "https://hey.xyz/about"
      })
    ).toBe(false);
  });

  it("reveals once a space follows the link", () => {
    expect(
      shouldRevealComposerLink({
        nextContent: "https://hey.xyz/about ",
        previousContent: "https://hey.xyz/about",
        url: "https://hey.xyz/about"
      })
    ).toBe(true);
  });
});
