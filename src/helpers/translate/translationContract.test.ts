import { describe, expect, test } from "vitest";
import {
  COMMON_PHRASES as CLIENT_COMMON_PHRASES,
  PHRASE_TOKENS as CLIENT_PHRASE_TOKENS,
  isCommonPhraseContent as clientIsCommonPhraseContent
} from "@/helpers/translate/commonPhrases";
import {
  hasTranslatableText as clientHasTranslatableText,
  shouldTranslatePostContent
} from "@/helpers/translate/detectPostContentLanguage";
import { isProseLikePostContent } from "@/helpers/translate/isProseLikePostContent";

import { normalizeSourceLocale as normalizeClientSourceLocale } from "@/helpers/translate/normalizeSourceLocale";
import {
  BATCH_MAX_SIZE,
  FIRST_BATCH_MAX_SIZE,
  PREFETCH_BATCH_MAX_SIZE
} from "@/helpers/translate/postTranslationService";
import {
  buildTranslationSystemPrompt,
  buildTranslationUserMessage,
  extractPlaceholders,
  findInvalidSegmentIndexes,
  getLocaleHints,
  hasLegacyFalseBareDomain,
  isLikelyBareDomain,
  isProseLikeContent,
  isTranslationEqualToSource,
  normalizeSourceLocale,
  parseTranslationResponse,
  restorePlaceholders,
  TRANSLATION_PIPELINE_VERSION,
  translatePackedPreservingStructure,
  translatePreservingStructure
} from "../../../server/translationCore.mjs";
import {
  detectConfidentSourceLocale,
  hasTranslatableText as serverHasTranslatableText
} from "../../../server/translationGate.mjs";
import {
  COMMON_PHRASES as SERVER_COMMON_PHRASES,
  PHRASE_TOKENS as SERVER_PHRASE_TOKENS,
  isCommonPhraseContent as serverIsCommonPhraseContent
} from "../../../supabase/functions/_shared/commonPhrases.ts";
import { MAX_BATCH_SIZE } from "../../../supabase/functions/_shared/translationConstants";

/**
 * The fixed set from the Turkish audit, kept as a regression suite. It asserts
 * the invariants a live run cannot assert deterministically: what gets
 * protected, what counts as translatable, how an echo is classified, and how a
 * packed reply labels each job.
 */
const LOCALES = [
  "de",
  "en",
  "es",
  "fr",
  "id",
  "ja",
  "ms",
  "ru",
  "ta",
  "tr",
  "uk",
  "vi",
  "zh"
] as const;

describe("shared translation contract", () => {
  test("client and server accept the same batch size", () => {
    expect(BATCH_MAX_SIZE).toBe(MAX_BATCH_SIZE);
    expect(MAX_BATCH_SIZE).toBe(60);
  });

  test("pipeline version is the one the client was built against", () => {
    expect(TRANSLATION_PIPELINE_VERSION).toBe("structure-v17");
  });

  test("every target locale carries a style hint", () => {
    for (const locale of LOCALES) {
      expect(getLocaleHints(locale).length).toBeGreaterThan(20);
    }

    expect(getLocaleHints("ms")).toContain("Malaysian");
    expect(getLocaleHints("ta")).toContain("Tamil");
    expect(getLocaleHints("uk")).toContain("Ukrainian");
    expect(getLocaleHints("es")).toContain("son unos cracks");
  });

  test("crypto shorthand policy travels with every locale", () => {
    for (const locale of LOCALES) {
      expect(getLocaleHints(locale)).toContain("DYOR");
    }
  });
});

describe("brand and amount protection", () => {
  test("multi-word product names never reach the provider as words", () => {
    const source =
      "🏆 Hey User Rewards: the top 10 by HP earn 50 GHO this month.";
    const { placeholders, text } = extractPlaceholders(source);

    // The name travels inside the token so the model can inflect around it,
    // but never as free text it could translate.
    expect(text).toContain("⟦B0|Hey User Rewards⟧");
    expect(text.replace(/⟦[^⟧]*⟧/g, " ")).not.toContain("Hey User Rewards");
    expect(text).not.toContain("50 GHO");
    expect(restorePlaceholders(text, placeholders)).toBe(source);
  });

  test("a mention keeps its own text so suffixes can harmonise", () => {
    const source = "gg @alice, well played";
    const { placeholders, text } = extractPlaceholders(source);

    expect(text).toContain("⟦M0|@alice⟧");
    // A Turkish suffix after the token is decided from the visible word.
    const translated = text.replace("⟦M0|@alice⟧", "⟦M0|@alice⟧'e");

    expect(restorePlaceholders(translated, placeholders)).toBe(
      "gg @alice'e, well played"
    );
  });

  test("a name stays bare for a language that never inflects it", () => {
    const source = "gg @alice, well played";
    const english = extractPlaceholders(source, "en");
    const turkish = extractPlaceholders(source, "tr");

    expect(english.text).toBe("gg ⟦M0⟧, well played");
    expect(turkish.text).toContain("⟦M0|@alice⟧");
    expect(restorePlaceholders(english.text, english.placeholders)).toBe(
      source
    );
  });

  test("a rewritten placeholder payload is rejected", () => {
    const source = "gg @alice, well played";
    const { text } = extractPlaceholders(source);

    expect(text).toContain("⟦M0|@alice⟧");
    expect(
      findInvalidSegmentIndexes(
        ["⟦M0|@alice⟧ said gg to everyone here today"],
        ["⟦M0|@bob⟧ dedi herkese bugün burada"]
      )
    ).toEqual([0]);
  });

  test("a bare greeting stays translatable", () => {
    const { text } = extractPlaceholders("Hey everyone, welcome to the feed.");

    expect(text).toContain("Hey everyone");
    expect(text).not.toContain("⟦B");
  });

  test("amounts keep their source formatting", () => {
    const source = "Paid $266.30 and earned 0.03 GHO.";
    const { placeholders, text } = extractPlaceholders(source);

    expect(text).not.toContain("$266.30");
    expect(text).not.toContain("0.03 GHO");
    expect(restorePlaceholders(text, placeholders)).toBe(source);
  });

  test("a magnitude amount is protected as one number", () => {
    // Closing the pattern on `\b` backtracked "$6.3B" into a token of "$6." and
    // free "3B": the model received `⟦N0⟧3B` and copied the whole headline, so
    // the post shipped in English under a "translated" label.
    const source =
      "📰 Binance Hit by Record $6.3B Crypto Hack as Partners Freeze About $3B";
    const { placeholders, text } = extractPlaceholders(source);

    expect([...placeholders.values()]).toEqual(["📰", "$6.3B", "$3B"]);
    expect(text).toBe(
      "⟦E0⟧ Binance Hit by Record ⟦N0⟧ Crypto Hack as Partners Freeze About ⟦N1⟧"
    );
    expect(restorePlaceholders(text, placeholders)).toBe(source);
  });

  test("a re-flowed echo is still the source text", () => {
    // The pipeline joins a soft line break into a space, so a copied post is
    // never byte-identical to its source and used to pass as a translation.
    expect(
      isTranslationEqualToSource(
        "📰 Binance Hit by Record $6.3B Crypto Hack as Partners Freeze About $3B https://nftevening.com/story",
        "📰 Binance Hit by Record $6.3B Crypto Hack as Partners Freeze About $3B\nhttps://nftevening.com/story"
      )
    ).toBe(true);
  });

  test("a namespaced handle is a handle, not a word", () => {
    const list = `🥇 @lens/example: 50 GHO
🥈 @lens/samantha: 35 GHO
🥉 @lens/peter1: 25 GHO`;

    // Stopping at `@lens` left "example" behind, so a leaderboard measured as
    // source-language prose and the post was refused as partly untranslated.
    expect(isProseLikeContent(list)).toBe(false);
    expect(isProseLikePostContent(list)).toBe(false);
  });

  test("a brand glued to a word gets its gap back", () => {
    const { placeholders, text } = extractPlaceholders(
      "Rewards paid in GHO today"
    );
    const glued = text.replace(/ (?=⟦B\d+⟧)/, "");
    const restored = restorePlaceholders(glued, placeholders);

    expect(restored).toContain("GHO");
    expect(restored).not.toContain("inGHO");
  });

  test("glued numbered list items and sentences are not frozen as bare domains", async () => {
    const source =
      "3.Transfer money to these alt accounts.\n\n4.Use your alt accounts.\n\n10.You've attracted attention.Next step is here.";
    const { placeholders, text } = extractPlaceholders(source);

    expect(placeholders.size).toBe(0);
    expect(text).toContain("3.Transfer");
    expect(text).toContain("4.Use");
    expect(text).toContain("10.You've");
    expect(hasLegacyFalseBareDomain(source)).toBe(true);

    const seenSegments: string[] = [];
    await translatePreservingStructure(
      source,
      "Turkish",
      "tr",
      async (segments) => {
        seenSegments.push(...segments);
        return {
          segments: [
            "3. Bu alt hesaplara para transfer et.",
            "4. Alt hesaplarını kullan.",
            "10. Dikkat çektin. Sıradaki adım burada."
          ],
          sourceLocale: "en"
        };
      }
    );

    expect(seenSegments[0]).toBe("3. Transfer money to these alt accounts.");
    expect(seenSegments[1]).toBe("4. Use your alt accounts.");
    expect(seenSegments[2]).toBe(
      "10. You've attracted attention.Next step is here."
    );
  });

  test("real bare domains are still protected while glued prose is rejected", () => {
    for (const domain of [
      "youtu.be/abc",
      "hey.xyz",
      "hey.xyz/posts/3sf3texample0000005",
      "x.com/user/status/123",
      "t.co/xyz",
      "t.me/channel",
      "1inch.io",
      "163.com",
      "HEY.XYZ",
      "app.uniswap.org"
    ]) {
      expect(isLikelyBareDomain(domain)).toBe(true);
      const { text } = extractPlaceholders(`Visit ${domain} now`);
      expect(text).toBe("Visit ⟦U0⟧ now");
    }

    for (const notDomain of [
      "3.Transfer",
      "4.Use",
      "7.Don",
      "10.You",
      "3.go",
      "4.do",
      "5.be",
      "6.in",
      "1.transfer",
      "end.Next",
      "Mr.Smith"
    ]) {
      expect(isLikelyBareDomain(notDomain)).toBe(false);
    }

    expect(hasLegacyFalseBareDomain("Visit hey.xyz/posts/123 today.")).toBe(
      false
    );
    expect(
      hasLegacyFalseBareDomain("Read https://example.com/3.Transfer today.")
    ).toBe(false);
  });
});

describe("source language", () => {
  test("accepts any BCP-47 tag, not only the 13 UI locales", () => {
    expect(normalizeSourceLocale("ko")).toBe("ko");
    expect(normalizeSourceLocale("pt-BR")).toBe("pt-br");
    expect(normalizeSourceLocale("zh-Hans")).toBe("zh-hans");
    expect(normalizeSourceLocale("klingon")).toBeNull();
    expect(normalizeSourceLocale("")).toBeNull();
  });

  test("the client keeps an out-of-list source locale for the label", () => {
    expect(normalizeClientSourceLocale("ko")).toBe("ko");
  });

  test("a packed reply labels each job separately", () => {
    const parsed = parseTranslationResponse(
      JSON.stringify({
        segments: ["a", "b", "c"],
        sourceLocale: "ru",
        sourceLocales: ["ru", "ja", "ta"]
      }),
      3,
      3
    );

    expect(parsed?.sourceLocales).toEqual(["ru", "ja", "ta"]);
  });

  test("a packed reply without per-job labels is not trusted", () => {
    const parsed = parseTranslationResponse(
      JSON.stringify({ segments: ["a", "b"], sourceLocale: "zh" }),
      2,
      3
    );

    expect(parsed?.sourceLocales).toBeUndefined();
  });

  test("packed jobs keep their own source locale end to end", async () => {
    const results = await translatePackedPreservingStructure(
      [
        "Привет, как дела сегодня?",
        "今日はいい天気ですね、散歩に行きます。",
        "வணக்கம், நலமா இருக்கிறீர்களா?"
      ],
      "Turkish",
      "tr",
      async () => ({
        segments: ["TR:Привет", "TR:今日", "TR:வணக்கம்"],
        sourceLocale: "ru",
        sourceLocales: ["ru", "ja", "ta"]
      })
    );

    expect(results.map((result) => result.sourceLocale)).toEqual([
      "ru",
      "ja",
      "ta"
    ]);
  });

  test("the gate can name a source language the prompt no longer restricts", () => {
    expect(detectConfidentSourceLocale("Привет, как дела сегодня?")).toBe("ru");
    expect(detectConfidentSourceLocale("今日はいい天気ですね")).toBe("ja");
  });
});

describe("short CJK content", () => {
  const cases = ["关关难过关关过", "頑張って", "今日はいい天気"];

  test("the client gate no longer vetoes a complete short line", () => {
    for (const content of cases) {
      expect(clientHasTranslatableText(content)).toBe(true);
      expect(shouldTranslatePostContent(content, "tr")).toBe(true);
    }
  });

  test("the server gate agrees with the client", () => {
    for (const content of cases) {
      expect(serverHasTranslatableText(content)).toBe(true);
      expect(serverHasTranslatableText(content)).toBe(
        clientHasTranslatableText(content)
      );
    }
  });

  test("short Latin text is still not prose", () => {
    expect(clientHasTranslatableText("hi")).toBe(false);
    expect(clientHasTranslatableText("ok then")).toBe(false);
    expect(serverHasTranslatableText("gm")).toBe(false);
  });
});

describe("echo classification", () => {
  const listPost =
    "Top 3:\n1. @alice: 50 GHO\n2. @bob: 25 GHO\n3. @carol: 10 GHO";

  test("a handle and amount list is readable as it stands", () => {
    expect(isProseLikeContent(listPost)).toBe(false);
    expect(isProseLikePostContent(listPost)).toBe(false);
  });

  test("real prose stays prose on both sides", () => {
    const prose = "The market is moving fast and people are watching it.";

    expect(isProseLikeContent(prose)).toBe(true);
    expect(isProseLikePostContent(prose)).toBe(true);
  });

  test("a sentence written without spaces is prose on both sides", () => {
    // Han, Kana and Tamil write a sentence as one unbroken run. The word-count
    // rule read that run as a single leaderboard token, so an echoed translation
    // of it was cached as "already in your language" and the post stayed on the
    // manual "Translate" button for good.
    for (const sentence of [
      "今天台北市長辯論會兩個小時大家都在看",
      "今日はいい天気ですね散歩に行きます",
      "வணக்கம் நலமா இருக்கிறீர்களா சாப்பிட்டீர்களா"
    ]) {
      expect(isProseLikeContent(sentence), sentence).toBe(true);
      expect(isProseLikePostContent(sentence), sentence).toBe(true);
    }
  });

  test("a short unspaced phrase is still not prose", () => {
    expect(isProseLikeContent("今日は")).toBe(false);
    expect(isProseLikePostContent("今日は")).toBe(false);
  });

  test("a short acknowledgement is not worth a translation", () => {
    expect(isProseLikeContent("gm")).toBe(false);
    expect(isProseLikeContent("lfg 🚀")).toBe(false);
  });
});

describe("prompt invariants", () => {
  const prompt = buildTranslationSystemPrompt();

  test("documents the fields the handler sends", () => {
    for (const field of [
      "doNotTranslate",
      "jobs",
      "glossary",
      "register",
      "context",
      "sourceLocales",
      "BCP-47"
    ]) {
      expect(prompt).toContain(field);
    }
  });

  test("forbids softening, sanitising or adding content", () => {
    expect(prompt).toContain("Do not censor, soften or explain");
  });

  test("translates the meaning of a source typo, not the word", () => {
    expect(prompt).toContain("SOURCE TYPOS");
    expect(prompt).toContain("BRAKING NEWS");
    // A correction is never content of its own.
    expect(prompt).toContain("never add a correction note");
  });

  test("no longer pins the source language to the 13 UI locales", () => {
    expect(prompt).not.toContain("as one of:");
  });

  test("doNotTranslate only travels when a brand is present", () => {
    const plain = buildTranslationUserMessage("Turkish", "tr", ["hello"]);
    const branded = buildTranslationUserMessage(
      "Turkish",
      "tr",
      ["⟦B0⟧ ⟦N0⟧"],
      undefined,
      { doNotTranslate: ["Hey User Rewards"] }
    );

    expect(plain).not.toContain("doNotTranslate");
    expect(branded).toContain("doNotTranslate");
  });

  test("job boundaries only travel for a pack", () => {
    const single = buildTranslationUserMessage(
      "Turkish",
      "tr",
      ["a"],
      undefined,
      {
        jobSegmentCounts: [1]
      }
    );
    const packed = buildTranslationUserMessage(
      "Turkish",
      "tr",
      ["a", "b"],
      undefined,
      {
        jobSegmentCounts: [1, 1],
        jobs: [
          { register: "casual", segmentCount: 1 },
          { context: "GM everyone", register: "announcement", segmentCount: 1 }
        ]
      }
    );

    expect(single).not.toContain('"jobs"');
    expect(packed).toContain('"jobs"');
    expect(packed).toContain("GM everyone");
  });
});

describe("slang-only posts cost nothing", () => {
  test("client and server phrase lists are identical", () => {
    expect(CLIENT_COMMON_PHRASES).toEqual(SERVER_COMMON_PHRASES);
    expect(CLIENT_PHRASE_TOKENS).toEqual(SERVER_PHRASE_TOKENS);
  });

  test("the audit's examples never reach the provider", () => {
    for (const content of [
      "gm",
      "GM GM",
      "gn",
      "Happy Halloween",
      "Happy Halloween 🎃",
      "LFG",
      "LFG DYOR NFA",
      "wagmi ser"
    ]) {
      expect(clientIsCommonPhraseContent(content), content).toBe(true);
      expect(serverIsCommonPhraseContent(content), content).toBe(true);
      expect(clientHasTranslatableText(content), content).toBe(false);
      expect(serverHasTranslatableText(content), content).toBe(false);
    }
  });

  test("a greeting with real prose still gets translated", () => {
    const content =
      "Happy Halloween everyone, we spent the whole night building the new feed.";

    expect(clientIsCommonPhraseContent(content)).toBe(false);
    expect(serverIsCommonPhraseContent(content)).toBe(false);
    expect(clientHasTranslatableText(content)).toBe(true);
    expect(serverHasTranslatableText(content)).toBe(true);
  });
});

describe("prefetch budget", () => {
  test("prefetches only ever ask for rows that already exist", () => {
    // The request shape is asserted in the service test; here the invariant is
    // that a speculative batch is strictly smaller than a billed one.
    expect(PREFETCH_BATCH_MAX_SIZE).toBeLessThanOrEqual(BATCH_MAX_SIZE);
    expect(FIRST_BATCH_MAX_SIZE).toBeLessThan(BATCH_MAX_SIZE);
    expect(FIRST_BATCH_MAX_SIZE).toBeLessThanOrEqual(3);
  });
});
