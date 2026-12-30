import { describe, expect, it } from "vitest";
import {
  decodeHtmlEntities,
  markdownToPlainText,
  markdownToReadableText,
  truncatePlainTextForShare
} from "@/helpers/markdownToPlainText";

describe("decodeHtmlEntities", () => {
  it("decodes hex and decimal entities", () => {
    expect(decodeHtmlEntities("Hey&#x20;fam")).toBe("Hey fam");
    expect(decodeHtmlEntities("Hey&#X20;fam")).toBe("Hey fam");
  });

  it("decodes an entity the translator spaced apart", () => {
    expect(decodeHtmlEntities("Here& #8217;s Why")).toBe("Here’s Why");
    expect(decodeHtmlEntities("Here&  #x2019; Why")).toBe("Here’ Why");
  });

  it("decodes a double escaped entity", () => {
    expect(decodeHtmlEntities("Here&amp;#8217;s Why")).toBe("Here’s Why");
  });

  it("leaves prose that only looks like an entity alone", () => {
    expect(decodeHtmlEntities("Fish & #1 chips")).toBe("Fish & #1 chips");
    expect(decodeHtmlEntities("R&D & #2 pencils")).toBe("R&D & #2 pencils");
  });

  it("decodes broken translator output missing the ampersand", () => {
    expect(decodeHtmlEntities("Tebrikler aile ve#x20;\u2728\uFE0F")).toBe(
      "Tebrikler aile ve \u2728\uFE0F"
    );
    expect(decodeHtmlEntities("aile ve #x20; world")).toBe("aile ve   world");
  });

  it("does not decode HTML numeric entities in the surrogate range", () => {
    expect(decodeHtmlEntities("keep &#xde80; here")).toBe("keep  here");
  });

  it("does not treat normal hashtags as entities", () => {
    expect(decodeHtmlEntities("hello #x20 world")).toBe("hello #x20 world");
    expect(decodeHtmlEntities("hello #robot")).toBe("hello #robot");
  });
});

describe("truncatePlainTextForShare", () => {
  it("returns short text unchanged", () => {
    expect(truncatePlainTextForShare("hello")).toBe("hello");
  });

  it("does not split emoji surrogate pairs at the max length boundary", () => {
    const prefix = "a".repeat(199);
    const text = `${prefix}😀 trailing`;
    const truncated = truncatePlainTextForShare(text, 200);

    expect(() => encodeURIComponent(truncated)).not.toThrow();
    expect(truncated.includes("\uD800")).toBe(false);
    expect(truncated.endsWith("…")).toBe(true);
  });

  it("strips unpaired surrogate escapes from plain text", () => {
    expect(markdownToPlainText("catch the wave **\\ude80** now")).toBe(
      "catch the wave now"
    );
  });

  it("prefers a word boundary when available", () => {
    const text = `${"word ".repeat(50)}end`;
    const truncated = truncatePlainTextForShare(text, 40);

    expect(truncated.endsWith("…")).toBe(true);
    expect(truncated.includes("word")).toBe(true);
  });

  it("does not split multi-codepoint emoji clusters (ZWJ, flags, skin tones, variation selectors)", () => {
    const cases = [
      `${"a".repeat(17)}👨‍👩‍👧‍👦 trailing`,
      `${"a".repeat(18)}🇹🇷 trailing`,
      `${"a".repeat(18)}👍🏽 trailing`,
      `${"a".repeat(19)}☀️ trailing`
    ];

    for (const input of cases) {
      const truncated = truncatePlainTextForShare(input, 20);
      expect(() => encodeURIComponent(truncated)).not.toThrow();
      expect(truncated).not.toContain("\uFFFD");
      expect(truncated).not.toContain("\u200D");
      expect(truncated.endsWith("…")).toBe(true);
    }
  });

  it("preserves underscores in URLs and handles while stripping markdown italics", () => {
    expect(
      markdownToPlainText(
        "Check _italic_ and __bold__ at https://example.com/foo_bar_baz with @john_doe_1"
      )
    ).toBe(
      "Check italic and bold at https://example.com/foo_bar_baz with @john_doe_1"
    );
  });

  it("truncates emoji-rich leaderboard posts without replacement characters", () => {
    const leaderboard =
      "The December Leaderboard is live on OnChainGM 🏆 $1,500 USDC pool for the Top 15 🥇 $500 🥈 $350 🥉 $200 How to score: • GM: +1 • Deploy: +1 • Mainnet badge mint: +5 • Bridge/swap: +1 per $1,000 🔄 Extra details here";
    const truncated = truncatePlainTextForShare(
      markdownToPlainText(leaderboard),
      200
    );

    expect(truncated).toContain("🏆");
    expect(truncated).toContain("🥇");
    expect(truncated).toContain("🥈");
    expect(truncated).toContain("🥉");
    expect(truncated).not.toContain("\uFFFD");
    expect(truncated.endsWith("…")).toBe(true);
  });

  it("strips markdown syntax while preserving paragraphs in markdownToReadableText", () => {
    const input =
      "**The December Leaderboard is live on OnChainGM 🏆**\n\n- _GM_: +1\n- `Deploy`: +1\n\nCheck [details](https://hey.xyz/posts/abc)";
    expect(markdownToReadableText(input)).toBe(
      "The December Leaderboard is live on OnChainGM 🏆\n\nGM: +1\nDeploy: +1\n\nCheck details"
    );
  });
});
