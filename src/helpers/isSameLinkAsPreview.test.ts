import { describe, expect, it } from "vitest";
import {
  isSameLinkAsPreview,
  isStandalonePreviewLink,
  shouldHideInlinePreviewLink,
  withoutPreviewLink
} from "@/helpers/isSameLinkAsPreview";

describe("isSameLinkAsPreview", () => {
  it("matches urls ignoring protocol and www", () => {
    expect(
      isSameLinkAsPreview("https://www.hey.xyz/community", "hey.xyz/community")
    ).toBe(true);
  });
});

describe("isStandalonePreviewLink", () => {
  it("is standalone when the url is on its own line", () => {
    const content =
      "📰 Macquarie news\n\nSource: The Business Times\nhttps://businesstimes.com.sg/article";

    expect(
      isStandalonePreviewLink(content, "https://businesstimes.com.sg/article")
    ).toBe(true);
  });

  it("is standalone after a Source/Kaynak label line", () => {
    const content =
      "Başlık\n\nKaynak: Reuters\nhttps://reuters.com/world/example";

    expect(
      isStandalonePreviewLink(content, "https://reuters.com/world/example")
    ).toBe(true);
  });

  it("is standalone when the url trails the whole post", () => {
    expect(
      isStandalonePreviewLink(
        "Read the story here https://hey.xyz/posts/abc",
        "https://hey.xyz/posts/abc"
      )
    ).toBe(true);
  });

  it("is not standalone when the url sits mid-sentence", () => {
    const content =
      "You can submit your request for any of the communities listed on the https://hey.xyz/community page.";

    expect(isStandalonePreviewLink(content, "https://hey.xyz/community")).toBe(
      false
    );
  });
});

describe("withoutPreviewLink", () => {
  const card = "https://decrypt.co/1/most-hyped";

  it("takes the card's link and the blank line before it off the end", () => {
    expect(withoutPreviewLink(`A headline.\n\n${card}`, card)).toBe(
      "A headline."
    );
    expect(withoutPreviewLink(`A headline.\n${card}\n`, card)).toBe(
      "A headline."
    );
  });

  it("keeps a text whose link is shown", () => {
    for (const content of [
      `See ${card} for more on it`,
      `${card}\n\nWhat I think of it`,
      "No link at all"
    ]) {
      expect(withoutPreviewLink(content, card)).toBe(content);
    }

    expect(withoutPreviewLink(`A headline.\n\n${card}`, null)).toBe(
      `A headline.\n\n${card}`
    );
  });
});

describe("shouldHideInlinePreviewLink", () => {
  it("hides only matching standalone preview links", () => {
    const content =
      "📰 Title\n\nSource: The Business Times\nhttps://businesstimes.com.sg/article";

    expect(
      shouldHideInlinePreviewLink(
        content,
        "https://businesstimes.com.sg/article",
        "https://businesstimes.com.sg/article"
      )
    ).toBe(true);
  });

  it("keeps mid-sentence links visible beside the preview card", () => {
    const content =
      "listed on the https://hey.xyz/community page for moderators";

    expect(
      shouldHideInlinePreviewLink(
        content,
        "https://hey.xyz/community",
        "https://hey.xyz/community"
      )
    ).toBe(false);
  });

  it("does not hide when preview url differs", () => {
    expect(
      shouldHideInlinePreviewLink(
        "https://hey.xyz/community",
        "https://hey.xyz/community",
        "https://other.xyz"
      )
    ).toBe(false);
  });
});
