import { describe, expect, test } from "vitest";
import { type CheckName, runChecks } from "./checks";
import posts from "./posts.json";

const failed = (
  source: string,
  translated: string,
  targetLocale = "tr",
  keep?: string[]
): CheckName[] =>
  runChecks({ keep, source, targetLocale, translated })
    .filter((result) => !result.pass)
    .map((result) => result.name);

describe("translation eval checks", () => {
  test("a faithful translation passes everything", () => {
    expect(
      failed(
        "GM @lens/stani! $LENS is up 12% today 🚀\n\n- read https://hey.xyz/a\n- vote #Lens",
        "Günaydın @lens/stani! $LENS bugün %12 yükseldi 🚀\n\n- oku https://hey.xyz/a\n- oy ver #Lens"
      )
    ).toEqual([]);
  });

  test("a changed handle, ticker, link or emoji is caught", () => {
    expect(
      failed(
        "Ask @lens/stani about $LENS at https://hey.xyz/a 🚀",
        "Sor @stani hakkında LENS adresinde https://hey.xyz 🙂 lütfen"
      )
    ).toEqual(expect.arrayContaining(["mentions", "tickers", "urls", "emoji"]));
  });

  test("numbers survive locale separators", () => {
    expect(
      failed(
        "ETH sits at $2,066.80 with 115 trades today",
        "ETH heute bei 2.066,80 $ mit 115 Trades",
        "de"
      )
    ).not.toContain("numbers");
  });

  test("a lost list line is caught", () => {
    expect(
      failed(
        "Plan:\n1. bridge funds\n2. swap them\n3. stake it all",
        "Plan: 1. fonları köprüle 2. takas et 3. hepsini stake et"
      )
    ).toEqual(expect.arrayContaining(["lines", "listItems"]));
  });

  test("text left in the source script is caught", () => {
    expect(
      failed(
        "今天市场很好，大家都在买入。",
        "今天市场很好，大家都在买入。",
        "en"
      )
    ).toContain("targetScript");
    expect(
      failed("The market is great today.", "今日の市場は素晴らしいです。", "ja")
    ).not.toContain("targetScript");
  });

  test("curated keep terms must appear verbatim", () => {
    expect(failed("F ..-.\nU ..-", "F ..-.\nU ..", "en", ["..-"])).toEqual([]);
    expect(failed("F ..-.", "F . . -", "en", ["..-."])).toContain("keep");
  });
});

describe("eval set", () => {
  test("every post has a unique id and never targets its own language", () => {
    expect(new Set(posts.map((post) => post.id)).size).toBe(posts.length);

    for (const post of posts) {
      expect(post.targets).not.toContain(post.sourceLanguage);
      expect(post.content.trim()).toBe(post.content);
    }
  });
});
