import { describe, expect, it } from "vitest";
import {
  expandCustomEmojiShortcodes,
  getCustomEmojiShortcodeForSrc,
  restoreCustomEmojiAltText
} from "@/helpers/emojis/customEmojis";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import { htmlFromComposerMarkdown } from "@/helpers/prosekit/markdown";

const LOGO = "![pink-blossom](/emojis/custom/pink-blossom.webp)";

describe("pink blossom renders as the logo", () => {
  it("expands the shortcode to the logo image", () => {
    expect(expandCustomEmojiShortcodes("GM :pink_blossom:")).toBe(`GM ${LOGO}`);
  });

  it("turns pasted alt text back into the logo, even glued together", () => {
    expect(expandCustomEmojiShortcodes("works. pink-blossompink-blossom")).toBe(
      `works. ${LOGO}${LOGO}`
    );
  });

  it("leaves paths, image alts and longer slugs alone", () => {
    for (const text of [
      "/x/pink-blossom.webp",
      "[pink-blossom](u)",
      "pink-blossom-shop",
      "my_pink-blossom"
    ]) {
      expect(restoreCustomEmojiAltText(text)).toBe(text);
    }
  });

  it("keeps a sentence-final logo", () => {
    expect(restoreCustomEmojiAltText("done pink-blossom.")).toBe(
      "done :pink_blossom:."
    );
  });

  it("drops the logo, shortcode or alt text, from plain-text previews", () => {
    expect(markdownToPlainText("Rewards sent :pink_blossom:")).toBe(
      "Rewards sent"
    );
    expect(markdownToPlainText("Onchain social pink-blossompink-blossom")).toBe(
      "Onchain social"
    );
    expect(markdownToPlainText(`hi ${LOGO}`)).toBe("hi");
    // Back-to-back shortcodes hold `_…_`; emphasis must not eat it first.
    expect(markdownToPlainText(":pink_blossom::pink_blossom:")).toBe("");
    expect(
      markdownToPlainText("GM :pink_blossom: and _you_ :pink_blossom:")
    ).toBe("GM and you");
  });

  it("shows the logo when editing a post that holds pasted alt text", () => {
    const html = htmlFromComposerMarkdown("GM pink-blossom");

    expect(html).toContain('data-custom-emoji="pink_blossom"');
  });

  it("gives the rendered image the shortcode as alt, so copy-paste keeps it", () => {
    expect(
      getCustomEmojiShortcodeForSrc("/emojis/custom/pink-blossom.webp")
    ).toBe(":pink_blossom:");
    expect(getCustomEmojiShortcodeForSrc("/other.webp")).toBeUndefined();
  });
});
