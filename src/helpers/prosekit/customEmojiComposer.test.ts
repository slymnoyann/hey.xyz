import { describe, expect, it } from "vitest";
import { htmlFromComposerMarkdown } from "./markdown";

const hasCustomEmoji = (html: string): boolean =>
  html.includes('data-custom-emoji="pink_blossom"') &&
  html.includes("/emojis/custom/pink-blossom.webp");

describe("htmlFromComposerMarkdown custom emoji", () => {
  it("keeps italic GM and pink blossom when editing", () => {
    const html = htmlFromComposerMarkdown("_GM_ :pink_blossom:");

    expect(html).toContain("<em>GM</em>");
    expect(hasCustomEmoji(html)).toBe(true);
  });

  it("keeps Lens-escaped shortcodes (:pink\\_blossom:)", () => {
    const html = htmlFromComposerMarkdown("_GM_ :pink\\_blossom:");

    expect(html).toContain("<em>GM</em>");
    expect(hasCustomEmoji(html)).toBe(true);
  });

  it("embeds plain shortcodes next to text", () => {
    const html = htmlFromComposerMarkdown("GM :pink_blossom:");

    expect(html).toContain("GM");
    expect(hasCustomEmoji(html)).toBe(true);
  });

  it("embeds shortcodes next to bold text", () => {
    const html = htmlFromComposerMarkdown("**GM** :pink_blossom:");

    expect(html).toContain("<strong>GM</strong>");
    expect(hasCustomEmoji(html)).toBe(true);
  });

  it("embeds shortcodes inside italic runs", () => {
    const html = htmlFromComposerMarkdown("_GM :pink_blossom:_");

    expect(hasCustomEmoji(html)).toBe(true);
  });

  it("embeds shortcodes on mention lines", () => {
    const html = htmlFromComposerMarkdown("hi @lens/hey :pink_blossom:");

    expect(html).toContain('data-mention="account"');
    expect(hasCustomEmoji(html)).toBe(true);
  });
});
