import { describe, expect, it } from "vitest";
import { htmlFromComposerMarkdown } from "./markdown";

describe("htmlFromComposerMarkdown formatting", () => {
  it("keeps bold italic and strike without stray paragraph tags", () => {
    const html = htmlFromComposerMarkdown("**bold** _italic_ ~~strike~~");

    expect(html.replace(/\n/g, "")).toBe(
      "<p><strong>bold</strong> <em>italic</em> <del>strike</del></p>"
    );
  });

  it("keeps marks next to custom emoji", () => {
    const html = htmlFromComposerMarkdown("**GM** :pink_blossom:");

    expect(html).toContain("<strong>GM</strong>");
    expect(html).toContain('data-custom-emoji="pink_blossom"');
    expect(html.trim().endsWith("</p>")).toBe(true);
    expect(html.match(/<\/p>/g)).toHaveLength(1);
  });

  it("keeps marks on mention lines", () => {
    const html = htmlFromComposerMarkdown(
      "**hello** @lens/hey _world_ ~~bye~~"
    );

    expect(html).toContain("<strong>hello</strong>");
    expect(html).toContain("<em>world</em>");
    expect(html).toContain("<del>bye</del>");
    expect(html).toContain('data-mention="account"');
    expect(html).toContain('data-value="hey"');
    expect(html.match(/<\/p>/g)).toHaveLength(1);
  });

  it("keeps marks wrapping a mention", () => {
    const html = htmlFromComposerMarkdown("**cc @lens/hey please**");

    expect(html).toContain("<strong>");
    expect(html).toContain('data-mention="account"');
    expect(html).toContain("</strong>");
  });

  it("hydrates each newline as its own composer paragraph", () => {
    const html = htmlFromComposerMarkdown("**one**\n_two_");

    expect(html.replace(/\n/g, "")).toBe(
      "<p><strong>one</strong></p><p><em>two</em></p>"
    );
  });
});
