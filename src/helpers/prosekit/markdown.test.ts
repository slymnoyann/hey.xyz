import { describe, expect, it } from "vitest";
import {
  htmlFromComposerMarkdown,
  markdownFromHTML
} from "@/helpers/prosekit/markdown";

const compactHtml = (html: string): string => html.replace(/\n/g, "");

describe("topic tag markdown escaping", () => {
  it("keeps a hashtag that starts a paragraph unescaped", () => {
    expect(markdownFromHTML("<p>#heyyz #lens #web3social</p>").trim()).toBe(
      "#heyyz #lens #web3social"
    );
  });

  it("keeps the first hashtag of every line unescaped", () => {
    expect(markdownFromHTML("<p>#one</p><p>#two</p>").trim()).toBe(
      "#one\n#two"
    );
  });

  it("leaves cashtags and inline hashtags untouched", () => {
    expect(markdownFromHTML("<p>buy $ETH #now</p>").trim()).toBe(
      "buy $ETH #now"
    );
  });

  it("round-trips a hashtag-only paragraph through the composer", () => {
    const markdown = markdownFromHTML("<p>#heyyz</p>").trim();

    expect(markdown).toBe("#heyyz");
    expect(compactHtml(htmlFromComposerMarkdown(markdown))).toBe(
      "<p>#heyyz</p>"
    );
  });
});
