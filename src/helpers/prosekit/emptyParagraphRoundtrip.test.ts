import { describe, expect, it } from "vitest";
import {
  htmlFromComposerMarkdown,
  markdownFromHTML
} from "@/helpers/prosekit/markdown";

const compactHtml = (html: string): string => html.replace(/\n/g, "");

describe("Bluesky newline markdown roundtrip", () => {
  it("saves adjacent paragraphs as a single newline", () => {
    expect(markdownFromHTML("<p>a</p><p>b</p>").trim()).toBe("a\nb");
    expect(markdownFromHTML("<div><p>a</p><p>b</p></div>").trim()).toBe("a\nb");
    expect(
      markdownFromHTML(
        '<p>a<br class="ProseMirror-trailingBreak"></p><p>b<br class="ProseMirror-trailingBreak"></p>'
      ).trim()
    ).toBe("a\nb");
    expect(compactHtml(htmlFromComposerMarkdown("a\nb"))).toBe(
      "<p>a</p><p>b</p>"
    );
  });

  it("does not treat serializer whitespace between paragraphs as a blank line", () => {
    expect(markdownFromHTML("<p>a</p>\n<p>b</p>").trim()).toBe("a\nb");
    expect(markdownFromHTML("<p>a</p>\n\n<p>b</p>").trim()).toBe("a\nb");
    expect(markdownFromHTML("<p>a</p>\n<p>b</p>").includes("\u200B")).toBe(
      false
    );
  });

  it("maps a hard break to the same single newline as Enter", () => {
    expect(markdownFromHTML("<p>line1<br>line2</p>").trim()).toBe(
      "line1\nline2"
    );
    expect(compactHtml(htmlFromComposerMarkdown("line1\nline2"))).toBe(
      "<p>line1</p><p>line2</p>"
    );
  });

  it("ignores ProseMirror trailing-break widgets after a single Enter", () => {
    expect(
      markdownFromHTML(
        '<p>aa<br><br class="ProseMirror-trailingBreak"></p>'
      ).trim()
    ).toBe("aa");
    expect(
      markdownFromHTML(
        '<p>aa<br>bb<br class="ProseMirror-trailingBreak"></p>'
      ).trim()
    ).toBe("aa\nbb");
  });

  it("hydrates each newline as its own composer paragraph", () => {
    expect(compactHtml(htmlFromComposerMarkdown("**one**\n_two_"))).toBe(
      "<p><strong>one</strong></p><p><em>two</em></p>"
    );
  });

  it("saves an empty paragraph as one blank line", () => {
    expect(markdownFromHTML("<p>a</p><p></p><p>b</p>").trim()).toBe("a\n\nb");
    expect(markdownFromHTML("<p>a</p><p><br></p><p>b</p>").trim()).toBe(
      "a\n\nb"
    );
    expect(
      markdownFromHTML(
        `<p>people.</p><p><br class="ProseMirror-trailingBreak"></p><p>Alex Hormozi</p>`
      ).trim()
    ).toBe("people.\n\nAlex Hormozi");
    expect(compactHtml(htmlFromComposerMarkdown("a\n\nb"))).toBe(
      "<p>a</p><p></p><p>b</p>"
    );
  });

  it("collapses stacked empty paragraphs to a single blank line", () => {
    const html = `<p>a</p>${"<p></p>".repeat(2)}<p>b</p>`;

    expect(markdownFromHTML(html).trim()).toBe("a\n\nb");
    expect(compactHtml(htmlFromComposerMarkdown("a\n\n\nb"))).toBe(
      "<p>a</p><p></p><p>b</p>"
    );
  });
});
