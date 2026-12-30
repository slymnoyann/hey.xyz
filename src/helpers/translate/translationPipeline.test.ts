import { describe, expect, test } from "vitest";
import { shouldTranslatePostContent } from "@/helpers/translate/detectPostContentLanguage";
import { hasCollapsedListLines } from "@/helpers/translate/hasCollapsedListLines";
import { hasGluedSentences } from "@/helpers/translate/hasGluedSentences";
import { isLabelList } from "@/helpers/translate/isLabelList";
import type { Locale } from "@/i18n/types";
import * as nodeCore from "../../../server/translationCore.mjs";
import { getTranslationGateVerdict as nodeGate } from "../../../server/translationGate.mjs";
import * as edgeCore from "../../../supabase/functions/_shared/translationCore";
import { getTranslationGateVerdict as edgeGate } from "../../../supabase/functions/_shared/translationGate";

const SAMPLES: Array<{ content: string; locale: Locale }> = [
  { content: "Bugün hava çok güzel ve herkes dışarıda.", locale: "tr" },
  { content: "Bugün hava çok güzel ve herkes dışarıda.", locale: "en" },
  {
    content: "The market is moving fast and people are watching.",
    locale: "en"
  },
  {
    content: "The market is moving fast and people are watching.",
    locale: "tr"
  },
  { content: "Guten Morgen, das ist ein schöner Tag für uns.", locale: "de" },
  { content: "Bonjour, merci pour le partage avec nous.", locale: "fr" },
  { content: "Hola, gracias por el mensaje para todos.", locale: "es" },
  { content: "おはようございます、今日はいい天気ですね。", locale: "ja" },
  { content: "今天天气很好，大家都在外面。", locale: "zh" },
  { content: "Доброе утро, сегодня отличная погода.", locale: "ru" },
  { content: "Доброго ранку, сьогодні чудова погода.", locale: "uk" },
  { content: "Chào buổi sáng, hôm nay trời đẹp quá.", locale: "vi" },
  { content: "gm", locale: "tr" },
  { content: "gm gn", locale: "en" },
  { content: "ok", locale: "tr" },
  { content: "🎉🎉🎉", locale: "en" },
  { content: "https://example.com/post", locale: "tr" },
  { content: "@alice", locale: "tr" },
  { content: "Il mercato si muove rapidamente oggi davvero.", locale: "en" },
  { content: "Rynek porusza się dzisiaj bardzo szybko.", locale: "en" }
];

describe("translation core parity", () => {
  test("both runtimes share the exact same system prompt", () => {
    expect(nodeCore.buildTranslationSystemPrompt()).toBe(
      edgeCore.buildTranslationSystemPrompt()
    );
  });

  test("both runtimes build the same user message", () => {
    for (const locale of ["tr", "de", "ja", "en"]) {
      const segments = ["First segment ⟦M0⟧", "Second segment"];

      expect(
        nodeCore.buildTranslationUserMessage("Turkish", locale, segments)
      ).toBe(edgeCore.buildTranslationUserMessage("Turkish", locale, segments));
    }
  });

  test("pipeline and legacy cache versions match", () => {
    expect(nodeCore.TRANSLATION_PIPELINE_VERSION).toBe(
      edgeCore.TRANSLATION_PIPELINE_VERSION
    );
    expect(nodeCore.LEGACY_TRANSLATION_CACHE_VERSIONS).toEqual(
      edgeCore.LEGACY_TRANSLATION_CACHE_VERSIONS
    );
  });

  test("both runtimes agree on what a label list is", () => {
    const samples = [
      `• Flex $FLEX
• Salesforce $CRM
• The Walt Disney Company $DIS`,
      `• Bank of America $BAC
• Johnson & Johnson $JNJ`,
      `• Shares rose sharply after the open
• Analysts expect the run to continue`,
      `• Buy now
1. Limited offer`,
      "No bullets here at all",
      "• Just $FLEX\n• Only $CRM"
    ];

    for (const sample of samples) {
      expect(nodeCore.isLabelList(sample)).toBe(edgeCore.isLabelList(sample));
      expect(edgeCore.isLabelList(sample)).toBe(isLabelList(sample));
    }
  });
});

describe("system prompt is prefix-cacheable", () => {
  const prompt = edgeCore.buildTranslationSystemPrompt();

  test("carries no request specific value", () => {
    expect(prompt).not.toMatch(/Turkish|German|Japanese/);
    expect(prompt).not.toMatch(/EXACTLY \d/);
    // Locale style hints must live in the user message, never the prefix.
    expect(prompt).not.toContain("Schönes Wochenende");
    expect(prompt).not.toContain("İyi hafta sonları");
  });

  test("satisfies the DeepSeek json mode requirement", () => {
    expect(prompt).toContain("json");
  });

  test("style hints travel in the user message", () => {
    const message = edgeCore.buildTranslationUserMessage("Turkish", "tr", [
      "hello"
    ]);

    expect(message).toContain("İyi hafta sonları");
    expect(JSON.parse(message).segmentCount).toBe(1);
  });
});

describe("restorePlaceholders", () => {
  test("reinserts a space when the model glues a hashtag to punctuation", () => {
    const source = "word. #CaptivatingAura #silentlanguage";
    const { placeholders } = nodeCore.extractPlaceholders(source);

    expect(
      nodeCore.restorePlaceholders("anlatıyor.⟦H0⟧ ⟦H1⟧", placeholders)
    ).toBe("anlatıyor. #CaptivatingAura #silentlanguage");
    expect(
      edgeCore.restorePlaceholders("anlatıyor.⟦H0⟧ ⟦H1⟧", placeholders)
    ).toBe("anlatıyor. #CaptivatingAura #silentlanguage");
  });

  test("does not space a hashtag that follows an ampersand", () => {
    const { placeholders } = nodeCore.extractPlaceholders("#8217");

    expect(nodeCore.restorePlaceholders("Here&⟦H0⟧;", placeholders)).toBe(
      "Here&#8217;"
    );
    expect(edgeCore.restorePlaceholders("Here&⟦H0⟧;", placeholders)).toBe(
      "Here&#8217;"
    );
  });
});

describe("html entity handling", () => {
  const source =
    "📰 Solana to Go Parabolic? Here&#8217;s Why SOL Can Explode by 1,100%";

  test("decodes entities before the provider ever sees them", async () => {
    const seen: string[][] = [];
    const translate = async (segments: string[]) => {
      seen.push(segments);

      return segments.map((segment) => segment.replace("Why", "neden"));
    };

    for (const core of [nodeCore, edgeCore]) {
      await core.translatePreservingStructure(
        source,
        "Turkish",
        "tr",
        translate
      );
    }

    // One call per core: the decoded headline passes validation first time.
    expect(seen).toHaveLength(2);

    for (const segments of seen) {
      const sent = segments.join("");

      // The entity is text by the time the provider is asked: a token inside a
      // word left it nowhere to put the apostrophe, and dropping one failed the
      // whole segment.
      expect(sent).toContain("Here’s Why");
      expect(sent).not.toContain("&#8217;");
      expect(sent).not.toContain("⟦T");
    }
  });

  test("carries the decoded apostrophe into the translation", async () => {
    const translate = async (segments: string[]) =>
      segments.map((segment) => segment.replace("Why", "neden"));

    const [edgeResult, nodeResult] = await Promise.all([
      edgeCore.translatePreservingStructure(source, "Turkish", "tr", translate),
      nodeCore.translatePreservingStructure(source, "Turkish", "tr", translate)
    ]);

    expect(nodeResult).toEqual(edgeResult);
    // Before the entity was decoded ahead of planning, this headline shipped as
    // its source text because the model dropped the mid-word token.
    expect(edgeResult.degraded).toBe(false);
    expect(edgeResult.translatedContent).toContain("Here’s neden");
    expect(edgeResult.translatedContent).not.toContain("& #8217;");
  });
});

describe("parseTranslationResponse", () => {
  test("parses a well formed payload", () => {
    expect(
      edgeCore.parseTranslationResponse(
        '{"segments":["a","b"],"sourceLocale":"en"}',
        2
      )
    ).toEqual({ segments: ["a", "b"], sourceLocale: "en" });
  });

  test("tolerates markdown fences", () => {
    expect(
      edgeCore.parseTranslationResponse(
        '```json\n{"segments":["a"],"sourceLocale":"tr"}\n```',
        1
      )
    ).toEqual({ segments: ["a"], sourceLocale: "tr" });
  });

  test("returns null instead of throwing on a count mismatch", () => {
    expect(() =>
      edgeCore.parseTranslationResponse(
        '{"segments":["a"],"sourceLocale":"en"}',
        2
      )
    ).not.toThrow();
    expect(
      edgeCore.parseTranslationResponse(
        '{"segments":["a"],"sourceLocale":"en"}',
        2
      )
    ).toBeNull();
  });

  test("rejects malformed and non string payloads", () => {
    expect(edgeCore.parseTranslationResponse("not json", 1)).toBeNull();
    expect(
      edgeCore.parseTranslationResponse(
        '{"segments":[1],"sourceLocale":"en"}',
        1
      )
    ).toBeNull();
    expect(
      edgeCore.parseTranslationResponse('{"sourceLocale":"en"}', 1)
    ).toBeNull();
  });

  test("drops an unsupported source locale but keeps the segments", () => {
    expect(
      edgeCore.parseTranslationResponse(
        '{"segments":["a"],"sourceLocale":"klingon"}',
        1
      )
    ).toEqual({ segments: ["a"], sourceLocale: null });
  });
});

describe("findInvalidSegmentIndexes", () => {
  test("accepts a faithful translation", () => {
    expect(
      edgeCore.findInvalidSegmentIndexes(
        ["Hello ⟦M0⟧", "line\nbreak"],
        ["Merhaba ⟦M0⟧", "satır\nsonu"]
      )
    ).toEqual([]);
  });

  test("flags a dropped placeholder", () => {
    expect(
      edgeCore.findInvalidSegmentIndexes(["Hello ⟦M0⟧"], ["Merhaba"])
    ).toEqual([0]);
  });

  test("flags a copied segment whose tokens were shortened", () => {
    // The provider copied the English sentence but dropped the visible-text
    // suffix of the mention token. Comparing the raw token spelling accepted
    // this as a translation, which is how a post shipped half translated.
    expect(
      edgeCore.findInvalidSegmentIndexes(
        ["Can someone help me with link to track ⟦M0|@hey⟧ revenue please."],
        ["Can someone help me with link to track ⟦M0⟧ revenue please."]
      )
    ).toEqual([0]);
  });

  test("accepts a mention the provider pasted back instead of its token", () => {
    const original = "Can someone help me with link to track ⟦M0|@hey⟧ please?";
    const placeholders = new Map([["⟦M0|@hey⟧", "@hey"]]);

    expect(
      edgeCore.findInvalidSegmentIndexes(
        [original],
        ["⟦M0|@hey⟧ gelirini takip etmem için bir bağlantı var mı?"],
        "tr",
        [placeholders]
      )
    ).toEqual([]);
    // Pasted back: same protected text, so nothing was lost.
    expect(
      edgeCore.findInvalidSegmentIndexes(
        [original],
        ["@hey gelirini takip etmem için bir bağlantı var mı?"],
        "tr",
        [placeholders]
      )
    ).toEqual([]);
    // Dropped: the mention is gone, which is still a corruption.
    expect(
      edgeCore.findInvalidSegmentIndexes(
        [original],
        ["gelirini takip etmem için bir bağlantı var mı?"],
        "tr",
        [placeholders]
      )
    ).toEqual([0]);
  });

  test("flags a duplicated placeholder", () => {
    expect(
      edgeCore.findInvalidSegmentIndexes(["Hi ⟦U0⟧"], ["Selam ⟦U0⟧ ⟦U0⟧"])
    ).toEqual([0]);
  });

  test("flags a changed line count", () => {
    expect(
      edgeCore.findInvalidSegmentIndexes(["one\ntwo"], ["bir two"])
    ).toEqual([0]);
  });

  test("flags empty and missing translations", () => {
    expect(
      edgeCore.findInvalidSegmentIndexes(["a", "b"], ["   ", undefined])
    ).toEqual([0, 1]);
  });
});

describe("resolveMaxTokens", () => {
  test("always caps generation well below the model ceiling", () => {
    expect(edgeCore.resolveMaxTokens(0)).toBe(256);
    expect(edgeCore.resolveMaxTokens(1_000)).toBe(656);
    expect(edgeCore.resolveMaxTokens(10_000)).toBe(4_256);
    expect(edgeCore.resolveMaxTokens(25_000)).toBe(10_256);
    expect(edgeCore.resolveMaxTokens(10_000_000)).toBe(12_288);
    expect(nodeCore.resolveMaxTokens(25_000)).toBe(
      edgeCore.resolveMaxTokens(25_000)
    );
    expect(nodeCore.resolveMaxTokens(10_000_000)).toBe(
      edgeCore.resolveMaxTokens(10_000_000)
    );
  });
});

describe("translatePreservingStructure", () => {
  const content =
    "Hello @alice, see https://example.com/post now.\n\nSecond paragraph here.";

  const runWithMock = (
    handler: (segments: string[], stage: string) => string[]
  ) => {
    const calls: Array<{ note?: string; segments: string[]; stage: string }> =
      [];

    const promise = edgeCore.translatePreservingStructure(
      content,
      "Turkish",
      "tr",
      async (segments, _language, _locale, stage, note) => {
        calls.push({ note, segments: [...segments], stage });
        return handler(segments, stage);
      }
    );

    return { calls, promise };
  };

  test("protects mentions and urls before sending them to the model", async () => {
    const { calls, promise } = runWithMock((segments) =>
      segments.map((segment) =>
        segment
          .replace("Hello", "Merhaba")
          .replace("Second paragraph here.", "Ikinci paragraf burada.")
      )
    );
    await promise;

    expect(calls).toHaveLength(1);
    expect(calls[0].stage).toBe("primary");
    expect(calls[0].segments).toHaveLength(2);
    expect(calls[0].segments[0]).toContain("⟦M0|@alice⟧");
    expect(calls[0].segments[0]).toContain("⟦U0⟧");
    // The handle only travels inside the token; it is never free text the model
    // could rewrite or drop.
    expect(calls[0].segments[0].replace(/⟦[^⟧]*⟧/g, " ")).not.toContain(
      "@alice"
    );
  });

  test("restores placeholders and paragraph structure", async () => {
    const { promise } = runWithMock((segments) =>
      segments.map((segment) =>
        segment.startsWith("Hello")
          ? segment.replace("Hello", "Merhaba")
          : `TR:${segment}`
      )
    );
    const { degraded, translatedContent } = await promise;

    expect(degraded).toBe(false);
    expect(translatedContent).toContain("@alice");
    expect(translatedContent).toContain("https://example.com/post");
    expect(translatedContent).toContain("Merhaba");
    expect(translatedContent.split("\n\n")).toHaveLength(2);
  });

  test("repairs only the broken segment", async () => {
    const { calls, promise } = runWithMock((segments, stage) => {
      if (stage === "primary") {
        // Second segment loses a line break; the first one is translated.
        return [
          segments[0].replace("Hello", "Merhaba").replace("now", "simdi"),
          "ikinci\nparagraf"
        ];
      }

      return segments.map((segment) => `onarilan ${segment}`);
    });
    const { degraded } = await promise;

    expect(calls).toHaveLength(2);
    expect(calls[1].stage).toBe("repair");
    expect(calls[1].segments).toHaveLength(1);
    expect(calls[1].segments[0]).toBe("Second paragraph here.");
    expect(degraded).toBe(false);
  });

  test("repairs a copied segment once instead of shipping the source", async () => {
    const calls: Array<{
      note?: string;
      segments: string[];
      stage: string;
    }> = [];
    const richContent =
      "Hello everyone, the market is moving fast today.\n\nSecond paragraph here.";

    const { degraded, translatedContent } =
      await edgeCore.translatePreservingStructure(
        richContent,
        "Turkish",
        "tr",
        async (segments, _language, _locale, stage, note) => {
          calls.push({ note, segments: [...segments], stage });
          return stage === "primary"
            ? segments
            : segments.map((segment) => `TR:${segment}`);
        }
      );

    // Both copied segments cost one extra call between them, not one per segment.
    expect(calls).toHaveLength(2);
    expect(calls[1].stage).toBe("repair");
    expect(calls[1].segments).toHaveLength(2);
    expect(calls[1].note).toBe("retranslate");
    expect(degraded).toBe(false);
    expect(translatedContent).toContain("TR:");
  });

  test("leaves a short or link-only segment alone when it comes back unchanged", async () => {
    const calls: string[][] = [];
    const { degraded } = await edgeCore.translatePreservingStructure(
      "Bitcoin 📰 https://example.com/very/long/path/for/nothing",
      "Turkish",
      "tr",
      async (segments) => {
        calls.push([...segments]);
        return segments;
      }
    );

    // Nothing here is prose, so an unchanged answer is not a failure and must
    // not buy a second provider call.
    expect(calls).toHaveLength(1);
    expect(degraded).toBe(false);
  });

  test("falls back to source text when the repair is still broken", async () => {
    const { promise } = runWithMock((segments, stage) =>
      stage === "primary"
        ? [segments[0], "hala\nbozuk"]
        : segments.map(() => "yine\nbozuk")
    );
    const { degraded, translatedContent } = await promise;

    expect(degraded).toBe(true);
    expect(translatedContent).toContain("Second paragraph here.");
    expect(translatedContent).not.toContain("bozuk");
  });

  test("survives a failing repair call", async () => {
    const { promise } = runWithMock((segments, stage) => {
      if (stage === "primary") {
        // The mention and url placeholders are gone from the first segment.
        return ["Merhaba, simdi bak.", segments[1]];
      }

      throw new Error("provider down");
    });
    const { degraded, translatedContent } = await promise;

    expect(degraded).toBe(true);
    expect(translatedContent).toContain("@alice");
    expect(translatedContent).toContain("https://example.com/post");
    expect(translatedContent).not.toContain("Merhaba");
  });

  test("repairs a copied segment even when its tokens were re-spelled", async () => {
    const source =
      "Can someone help me with link to track @hey revenue please.\n\nI need it asap";
    const calls: Array<{ note?: string; stage: string }> = [];

    const { degraded, translatedContent } =
      await edgeCore.translatePreservingStructure(
        source,
        "Turkish",
        "tr",
        async (segments, _language, _locale, stage, note) => {
          calls.push({ note, stage });

          return {
            segments: segments.map((segment) =>
              segment.includes("⟦M0|@hey⟧")
                ? stage === "primary"
                  ? // Copied, with the visible-text suffix dropped.
                    segment.replace("⟦M0|@hey⟧", "⟦M0⟧")
                  : "⟦M0|@hey⟧ gelirini takip etmek için bir bağlantı var mı?"
                : "Bir an önce lazım"
            ),
            sourceLocale: "en"
          };
        }
      );

    expect(calls).toHaveLength(2);
    expect(calls[1].stage).toBe("repair");
    expect(calls[1].note).toBe("retranslate");
    expect(degraded).toBe(false);
    // The first paragraph is translated, not the English source behind it.
    expect(translatedContent).toBe(
      "@hey gelirini takip etmek için bir bağlantı var mı?\n\nBir an önce lazım"
    );
  });

  test("accepts a request that becomes a question in the target language", async () => {
    const { degraded, translatedContent } =
      await edgeCore.translatePreservingStructure(
        "Can someone help me with link to track @hey revenue please.",
        "Turkish",
        "tr",
        async (segments) => ({
          segments: segments.map(
            () => "⟦M0|@hey⟧ gelirini takip etmek için bir bağlantı var mı?"
          ),
          sourceLocale: "en"
        })
      );

    // "Can someone…" is a question in Turkish; demanding the source's exact
    // question-mark count rejected every correct translation of it.
    expect(degraded).toBe(false);
    expect(translatedContent).toContain("var mı?");
  });

  test("never calls the model when nothing is translatable", async () => {
    const calls: string[][] = [];
    const { degraded, translatedContent } =
      await edgeCore.translatePreservingStructure(
        "```\nconst a = 1;\n```",
        "Turkish",
        "tr",
        async (segments) => {
          calls.push([...segments]);
          return segments;
        }
      );

    expect(calls).toHaveLength(0);
    expect(degraded).toBe(false);
    expect(translatedContent).toBe("```\nconst a = 1;\n```");
  });

  test("keeps composer blank-line placeholders out of model segments", async () => {
    const calls: string[][] = [];
    const content = "HEY Polling\n\n\u200B\n\nTest";
    const { degraded, translatedContent } =
      await edgeCore.translatePreservingStructure(
        content,
        "Turkish",
        "tr",
        async (segments) => {
          calls.push([...segments]);
          return segments.map((segment) => `TR:${segment}`);
        }
      );

    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual(["HEY Polling", "Test"]);
    expect(degraded).toBe(false);
    expect(translatedContent).toContain("\u200B");
    expect(translatedContent).toContain("TR:HEY Polling");
    expect(translatedContent).toContain("TR:Test");
  });

  test("keeps a Han paragraph the Latin length band would have rejected", async () => {
    // The Taipei debate post from the feed. A long Han paragraph becomes ~3x
    // more letters in Turkish, so the Latin-measured band read every such
    // paragraph as "skipped a clause"; the segment fell back to its source text
    // and the server answered "partly untranslated" on every attempt, which is
    // why the post never translated for any reader.
    const source = [
      "昨天中午，兩個小時的台北市長辯論會。",
      "一邊是，做了 4 年的現任市長蔣萬安，\n手上握著滿滿的數據、政績與減債金額。",
      "一邊是，第一次選市長的沈伯洋，\n被對手反覆質問 10 年前說過的一句話，\n被說:不懂市政、只是包裝出來的。",
      "可是台北有越來越多人的眼神，\n已經沒有光了。"
    ].join("\n\n");
    const turkish = [
      "Dün öğlen, iki saatlik Taipei belediye başkanlığı tartışması.",
      "Bir tarafta 4 yıldır görevde olan mevcut başkan Chiang Wan-an,\nelinde dolu dolu veriler, icraatlar ve borç azaltma rakamları.",
      "Diğer tarafta, ilk kez belediye başkanlığına aday olan Shen Po-yang,\nraklibi tarafından 10 yıl önce söylediği bir sözle defalarca sorgulandı,\nbilmediği şehircilikle, sadece paketlenmiş biri olduğu söylendi.",
      "Ama Taipei'de giderek daha fazla insanın gözlerinde\nartık ışık kalmamış."
    ];

    const { degraded, translatedContent, sourceLocale } =
      await edgeCore.translatePreservingStructure(
        source,
        "Turkish",
        "tr",
        async (segments) => ({
          segments: segments.map(
            (segment) =>
              turkish[source.split("\n\n").indexOf(segment)] ?? `TR:${segment}`
          ),
          sourceLocale: "zh-hant"
        })
      );

    expect(degraded).toBe(false);
    expect(sourceLocale).toBe("zh-hant");
    expect(translatedContent).toContain("Diğer tarafta");
    expect(translatedContent).not.toContain("一邊是");
  });

  test("splits a sentence boundary the author glued together", async () => {
    // "…this bird?Does anyone know…" came back as "…bilen var mı?Bu kuşun…":
    // the model mirrors the shape it is given, so the boundary is repaired
    // before the provider sees it.
    const seen: string[] = [];

    const { translatedContent } = await edgeCore.translatePreservingStructure(
      "Does anyone know the name of this bird?Does anyone know the name of this bird? @hey",
      "Turkish",
      "tr",
      async (segments) => {
        seen.push(...segments);
        return segments.map((segment) =>
          segment
            .replace(
              "Does anyone know the name of this bird?",
              "Bu kuşun adını bilen var mı?"
            )
            .replace(
              "Does anyone know the name of this bird?",
              "Bu kuşun adını bilen var mı?"
            )
        );
      }
    );

    expect(seen[0]).toContain("bird? Does");
    expect(translatedContent).toContain("var mı? Bu kuşun");
    expect(translatedContent).toContain("@hey");
  });

  test("never splits a url query string", async () => {
    // The split runs on tokenised text, so `?page=` inside a protected link is
    // not a sentence boundary.
    const seen: string[] = [];

    const { translatedContent } = await edgeCore.translatePreservingStructure(
      "Is it live?https://example.com/post?page=2",
      "Turkish",
      "tr",
      async (segments) => {
        seen.push(...segments);
        return segments.map((segment) =>
          segment.replace("Is it live", "Canlı mı")
        );
      }
    );

    expect(seen[0]).not.toContain("page=2");
    expect(translatedContent).toContain("https://example.com/post?page=2");
  });

  test("node and edge cores produce identical output", async () => {
    const translate = async (segments: string[]) =>
      segments.map((segment, index) => `TR${index}:${segment}`);

    const [edgeResult, nodeResult] = await Promise.all([
      edgeCore.translatePreservingStructure(
        content,
        "Turkish",
        "tr",
        translate
      ),
      nodeCore.translatePreservingStructure(content, "Turkish", "tr", translate)
    ]);

    expect(nodeResult).toEqual(edgeResult);
  });
});

describe("packed translations", () => {
  test("node and edge packing helpers match", () => {
    const jobs = [
      { content: "short one", locale: "tr" },
      { content: "short two", locale: "tr" },
      { content: "short de", locale: "de" },
      {
        content: `${"long ".repeat(80)}post with a fence\n\`\`\`\ncode\n\`\`\``,
        locale: "tr"
      }
    ];

    expect(
      nodeCore.groupPackableTranslationJobs(
        jobs,
        (job: { content: string }) => job.content,
        (job: { locale: string }) => job.locale
      )
    ).toEqual(
      edgeCore.groupPackableTranslationJobs(
        jobs,
        (job) => job.content,
        (job) => job.locale
      )
    );
  });

  test("packs several contents into one primary provider call", async () => {
    const calls: Array<{ segments: string[]; stage: string }> = [];
    const contents = [
      "Hello friends this is really something.",
      "Another sentence about the market today."
    ];

    const [edgeResults, nodeResults] = await Promise.all([
      edgeCore.translatePackedPreservingStructure(
        contents,
        "Turkish",
        "tr",
        async (segments, _language, _locale, stage) => {
          calls.push({ segments: [...segments], stage });
          return segments.map((segment) => `TR:${segment}`);
        }
      ),
      nodeCore.translatePackedPreservingStructure(
        contents,
        "Turkish",
        "tr",
        async (segments: string[]) => segments.map((segment) => `TR:${segment}`)
      )
    ]);

    expect(calls.filter((call) => call.stage === "primary")).toHaveLength(1);
    expect(calls[0].segments).toHaveLength(2);
    expect(edgeResults).toHaveLength(2);
    expect(nodeResults).toEqual(edgeResults);
    expect(edgeResults[0].translatedContent).toContain("TR:");
    expect(edgeResults[1].translatedContent).toContain("TR:");
  });
});

describe("server translation gate", () => {
  test("node and edge gates agree", () => {
    for (const { content, locale } of SAMPLES) {
      expect(nodeGate(content, locale)).toEqual(edgeGate(content, locale));
    }
  });

  test("never vetoes content the client would have translated", () => {
    for (const { content, locale } of SAMPLES) {
      if (edgeGate(content, locale)) {
        expect(shouldTranslatePostContent(content, locale)).toBe(false);
      }
    }
  });

  test("blocks untranslatable content", () => {
    expect(edgeGate("gm", "tr")?.reason).toBe("not-translatable");
    expect(edgeGate("ok", "tr")?.reason).toBe("not-translatable");
    expect(edgeGate("hello", "tr")?.reason).toBe("not-translatable");
    expect(edgeGate("🎉🎉🎉", "en")?.reason).toBe("not-translatable");
    expect(edgeGate("@alice", "tr")?.reason).toBe("not-translatable");
  });

  test("blocks content already written in the target language", () => {
    expect(edgeGate("merhaba bu bir gönderi ve daha fazla", "tr")).toEqual({
      reason: "same-language",
      sourceLocale: "tr"
    });
    // Two function words plus the exclusive `ı` are enough evidence; this used
    // to fall through to the model and come back unchanged on every render.
    expect(edgeGate("Bugün hava çok güzel ve herkes dışarıda.", "tr")).toEqual({
      reason: "same-language",
      sourceLocale: "tr"
    });
    expect(
      edgeGate(
        "Bugün bitcoin ve market hakkında uzun bir konuşma yaptık arkadaşlarla beraber",
        "en"
      )
    ).toBeNull();
    expect(
      edgeGate("おはようございます、今日はいい天気ですね。", "ja")?.reason
    ).toBe("same-language");
  });

  test("lets foreign content through", () => {
    expect(
      edgeGate("The market is moving fast and people are watching.", "tr")
    ).toBeNull();
    expect(
      edgeGate("Bugün hava çok güzel ve herkes dışarıda.", "en")
    ).toBeNull();
  });
});

describe("translation equals source detection", () => {
  const SOURCE =
    "📰 Solana to Go Parabolic? Here&#8217;s Why SOL Can Explode by 1,100%\nhttps://cryptopotato.com/solana-parabolic/";

  test("node and edge agree", () => {
    const cases = [
      [SOURCE, SOURCE],
      ["Here& #8217;s Why", "Here&#8217;s Why"],
      ["Here&  #x2019; Why", "Here’ Why"],
      ["Here&amp;#8217;s Why", "Here&#8217;s Why"],
      ["Piyasa hizla hareket ediyor.", SOURCE]
    ];

    for (const [translated, source] of cases) {
      expect(nodeCore.isTranslationEqualToSource(translated, source)).toBe(
        edgeCore.isTranslationEqualToSource(translated, source)
      );
    }
  });

  test("catches a translation that is really the source text", () => {
    for (const core of [nodeCore, edgeCore]) {
      expect(core.isTranslationEqualToSource(SOURCE, SOURCE)).toBe(true);
      expect(
        core.isTranslationEqualToSource("Here& #8217;s Why", "Here’s Why")
      ).toBe(true);
      expect(
        core.isTranslationEqualToSource(
          "Here&amp;#8217;s Why",
          "Here&#8217;s Why"
        )
      ).toBe(true);
    }
  });

  test("keeps a real translation", () => {
    for (const core of [nodeCore, edgeCore]) {
      expect(
        core.isTranslationEqualToSource(
          "📰 Solana Parabolik mi? SOL Neden %1.100 Yükselebilir",
          SOURCE
        )
      ).toBe(false);
    }
  });
});

describe("hard-wrapped paragraphs", () => {
  const SOURCE =
    "A normal crypto wallet hides a 12-word secret behind a single click. Lose\nthat phrase, and the account is gone forever.\n\n🔧 Three concrete examples:\n• Zengo — payments-grade MPC\n• Fireblocks — institutional MPC";

  test("asks the provider for a reflowable line, not the author's wraps", async () => {
    const seen: string[][] = [];
    const translate = async (segments: string[]) => {
      seen.push([...segments]);
      // Every lowercase word changes, as in a real translation; a bare prefix
      // keeps the source words, which the residue check reads as untranslated.
      return segments.map(
        (segment) =>
          `TR:${segment.replace(/\p{Ll}{2,}/gu, (word) => `${word}ı`)}`
      );
    };

    const result = await edgeCore.translatePreservingStructure(
      SOURCE,
      "Turkish",
      "tr",
      translate
    );

    // The prose paragraph is one line, so the provider cannot fail by wrapping
    // it differently; the list keeps the newlines that make it a list.
    expect(seen[0]).toHaveLength(2);
    expect(seen[0][0]).toBe(
      "A normal crypto wallet hides a 12-word secret behind a single click. Lose that phrase, and the account is gone forever."
    );
    expect(seen[0][1]).toContain(
      "• Zengo — payments-grade MPC\n• Fireblocks — institutional MPC"
    );
    expect(result.degraded).toBe(false);
  });

  test("keeps list structure and reflows the prose in the output", async () => {
    const translate = async (segments: string[]) =>
      segments.map((segment) => `TR:${segment}`);

    const [edgeResult, nodeResult] = await Promise.all([
      edgeCore.translatePreservingStructure(SOURCE, "Turkish", "tr", translate),
      nodeCore.translatePreservingStructure(SOURCE, "Turkish", "tr", translate)
    ]);

    expect(nodeResult).toEqual(edgeResult);
    expect(edgeResult.translatedContent).toContain("Lose that phrase");
    expect(edgeResult.translatedContent).not.toContain("Lose\nthat phrase");
    expect(edgeResult.translatedContent).toContain(
      "• Zengo — payments-grade MPC\n• Fireblocks — institutional MPC"
    );
  });

  test("keeps unicode dash list lines on their own lines", async () => {
    const source =
      "New Waitlist: Identity Units\n\n🪂 Register : identityunits.fun/claim\n— Complete All Task\n– Submit EVM Address\n— Done";
    const seen: string[][] = [];
    const translate = async (segments: string[]) => {
      seen.push([...segments]);
      return segments.map((segment) => `TR:${segment}`);
    };

    const [edgeResult, nodeResult] = await Promise.all([
      edgeCore.translatePreservingStructure(source, "Turkish", "tr", translate),
      nodeCore.translatePreservingStructure(source, "Turkish", "tr", translate)
    ]);

    const list =
      "🪂 Register : identityunits.fun/claim\n— Complete All Task\n– Submit EVM Address\n— Done";

    expect(nodeResult).toEqual(edgeResult);
    expect(seen[0][0]).toBe("New Waitlist: Identity Units");
    expect(seen[0][1]).toContain(
      "\n— Complete All Task\n– Submit EVM Address\n— Done"
    );
    expect(edgeResult.translatedContent).toBe(
      `TR:New Waitlist: Identity Units\n\nTR:${list}`
    );
    expect(edgeResult.degraded).toBe(false);

    const dashList = "Title\n— one\n– two\n‒ three\n― four\n− five\n⁃ six";
    expect(nodeCore.unwrapSoftLineBreaks(dashList)).toBe(dashList);
    expect(edgeCore.unwrapSoftLineBreaks(dashList)).toBe(dashList);
  });

  test("keeps short Enter lines in posts and comments", () => {
    const source =
      "GM ✅\nDeploy ✅\nHash\n0xcbc92f7628553fc3ec85b21a39eac265a62eb3a5ebf0abe1a17d05f6baeead9b\n👍🏃‍♂️";

    expect(nodeCore.unwrapSoftLineBreaks(source)).toBe(source);
    expect(edgeCore.unwrapSoftLineBreaks(source)).toBe(source);
    expect(hasCollapsedListLines("GM ✅ Deploy ✅ Hash", source)).toBe(true);
    expect(hasCollapsedListLines(source, source)).toBe(false);
  });

  test("a link line keeps its own newline", () => {
    // Joining it moved the URL into the middle of the translated sentence:
    // "…ortaklar yaklaşık $3B https://nftevening.com/… dondurdu".
    for (const head of [
      "📰 Binance Hit by Record $6.3B Crypto Hack as Partners Freeze About $3B",
      "Binance Hit by Record $6.3B Crypto Hack as Partners Freeze About $3B"
    ]) {
      for (const link of [
        "https://nftevening.com/binance-hit-by-record-6-3b-crypto-hack/",
        "nftevening.com/binance-hit-by-record-6-3b-crypto-hack/"
      ]) {
        const source = `${head}\n${link}`;

        expect(nodeCore.unwrapSoftLineBreaks(source)).toBe(source);
        expect(edgeCore.unwrapSoftLineBreaks(source)).toBe(source);
        expect(hasCollapsedListLines(source, source)).toBe(false);
        expect(
          hasCollapsedListLines(
            `📰 Rekor $6.3B'lik kripto hack'i Binance'i vurdu ${link}`,
            source
          )
        ).toBe(true);
      }
    }
  });

  test("rejects a stored translation that kept a glued sentence boundary", () => {
    // The model mirrors the shape it is given, so "…this bird?Does anyone…"
    // came back as "…bilen var mı?Bu kuşun…". Both cores put the space back
    // before the provider sees the text, and both reject a stored row that
    // still has it missing.
    const glued = "Bu kuşun adını bilen var mı?Bu kuşun adını bilen var mı?";
    const spaced = "Bu kuşun adını bilen var mı? Bu kuşun adını bilen var mı?";

    for (const core of [nodeCore, edgeCore]) {
      expect(core.hasGluedSentences(glued)).toBe(true);
      expect(core.hasGluedSentences(spaced)).toBe(false);
      // A period is ambiguous (`U.S.A`), so only `?` and `!` count.
      expect(core.hasGluedSentences("U.S.A. is a country")).toBe(false);
    }

    expect(hasGluedSentences(glued)).toBe(true);
    expect(hasGluedSentences(spaced)).toBe(false);
    expect(hasGluedSentences("U.S.A. is a country")).toBe(false);
  });

  test("treats a joined unicode dash list as a stale translation", () => {
    const source =
      "New Waitlist: Identity Units\n\n🪂 Register : identityunits.fun/claim\n— Complete All Task\n– Submit EVM Address\n— Done";
    const collapsed =
      "Yeni Bekleme Listesi: Kimlik Birimleri\n\n🪂 Kayıt Ol : identityunits.fun/claim — Tüm Görevleri Tamamla – EVM Adresini Gönder — Tamamlandı";
    const kept =
      "Yeni Bekleme Listesi: Kimlik Birimleri\n\n🪂 Kayıt Ol : identityunits.fun/claim\n— Tüm Görevleri Tamamla\n– EVM Adresini Gönder\n— Tamamlandı";
    const prose =
      "A normal crypto wallet hides a 12-word secret behind a single click. Lose\nthat phrase, and the account is gone forever.";
    const proseTranslation = "Kaybet o ifadeyi ve hesap sonsuza dek gider.";

    for (const core of [nodeCore, edgeCore]) {
      expect(core.hasCollapsedListLines(collapsed, source)).toBe(true);
      expect(core.hasCollapsedListLines(kept, source)).toBe(false);
      expect(core.hasCollapsedListLines(proseTranslation, prose)).toBe(false);
    }

    expect(hasCollapsedListLines(collapsed, source)).toBe(true);
    expect(hasCollapsedListLines(kept, source)).toBe(false);
    expect(hasCollapsedListLines(proseTranslation, prose)).toBe(false);
  });

  test("keeps the markdown escape glued to a hashtag", async () => {
    const source = "\\#MPCWallets #SelfCustody #SeedPhrase";
    const translate = async (segments: string[]) => segments;

    const [edgeResult, nodeResult] = await Promise.all([
      edgeCore.translatePreservingStructure(source, "Turkish", "tr", translate),
      nodeCore.translatePreservingStructure(source, "Turkish", "tr", translate)
    ]);

    expect(nodeResult).toEqual(edgeResult);
    // The backslash keeps `#MPCWallets` from rendering as a heading; a space
    // between the two instead rendered a literal backslash in the post.
    expect(edgeResult.translatedContent).toBe(source);
    expect(edgeResult.translatedContent).not.toContain("\\ #");
  });
});

describe("hasUntranslatedProse", () => {
  const SOURCE =
    "A normal crypto wallet hides a 12-word secret behind a single click for you.\n\n🧩 MPC wallets skip the seed phrase entirely when you create one today.";

  const STOCK_POST_HEADLINE =
    ":pink_blossom: BIG BRAKING NEWS: Securitize launches trading for 13 new tokenized stocks on Solana.";
  const STOCK_LIST = `• Flex $FLEX
• Salesforce $CRM
• Lumentum $LITE
• GameStop $GME
• Exxon Mobil $XOM
• Merck & Co. $MRK
• Lockheed Martin $LMT
• Arista Networks $ANET
• Texas Instruments $TXN
• Johnson & Johnson $JNJ
• Seagate Technology $STX
• Uber Technologies $UBER
• The Walt Disney Company $DIS`;

  test("flags a stored translation that kept a source paragraph", () => {
    const mixed =
      "Normal bir kripto cüzdanı 12 kelimelik sırrı tek tıklamanın arkasına saklar.\n\n🧩 MPC wallets skip the seed phrase entirely when you create one today.";

    for (const core of [nodeCore, edgeCore]) {
      expect(core.hasUntranslatedProse(mixed, SOURCE, "tr")).toBe(true);
    }
  });

  test("keeps a translation that only repeats the reader's language", () => {
    const source =
      "The market is moving fast and people are watching the charts.\n\nMerhaba arkadaşlar, bugün hava çok güzel ve herkes dışarıda.";
    const translated =
      "Piyasa hızlı hareket ediyor ve insanlar grafikleri izliyor.\n\nMerhaba arkadaşlar, bugün hava çok güzel ve herkes dışarıda.";

    for (const core of [nodeCore, edgeCore]) {
      expect(core.hasUntranslatedProse(translated, source, "tr")).toBe(false);
    }
  });

  test("ignores a run that carries no prose", () => {
    const tags = "\\#MPCWallets #SelfCustody #SeedPhrase";

    for (const core of [nodeCore, edgeCore]) {
      expect(core.hasUntranslatedProse(tags, tags, "tr")).toBe(false);
    }
  });

  test("keeps a fully translated post", () => {
    for (const core of [nodeCore, edgeCore]) {
      expect(
        core.hasUntranslatedProse(
          "Normal bir kripto cüzdanı 12 kelimelik sırrı tek tıklamanın arkasına saklar.\n\n🧩 MPC cüzdanları seed phrase i tamamen atlar.",
          SOURCE,
          "tr"
        )
      ).toBe(false);
    }
  });

  test("a link line is shipped as written, not missed prose", () => {
    const source =
      "📰 Binance Hit by Record $6.3B Crypto Hack as Partners Freeze About $3B\n\nnftevening.com/binance-hit-by-record-6-3b-crypto-hack/";
    const translated =
      "📰 Rekor $6.3B'lik kripto hack'i Binance'i vurdu, ortaklar yaklaşık $3B dondurdu\n\nnftevening.com/binance-hit-by-record-6-3b-crypto-hack/";

    for (const core of [nodeCore, edgeCore]) {
      expect(core.hasUntranslatedProse(translated, source, "tr")).toBe(false);
    }
  });

  test("a leaderboard of namespaced handles is not untranslated prose", () => {
    const list = `🥇 @lens/example: 50 GHO
🥈 @lens/samantha: 35 GHO
🥉 @lens/peter1: 25 GHO
4️⃣ @lens/william_: 20 GHO
5️⃣ @lens/zoephotos: 17 GHO
6️⃣ @lens/benjamin: 16 GHO
7️⃣ @lens/barbara_s: 14 GHO
8️⃣ @lens/charlott: 12 GHO
9️⃣ @lens/clara: 11 GHO
🔟 @lens/dan_wb: 10 GHO`;
    const source = `**🏆 Hey User Rewards: October winners have been paid!**

All October rewards have been sent as tips to the top 10. :pink_blossom:

${list}

Check your notifications and wallet 🎉
November is already underway. Earn HP by posting, commenting, reposting, quoting and inviting friends to Premium. The top 10 win GHO again.`;
    const translated = `**🏆 Hey User Rewards: Ekim kazananlarının ödemeleri yapıldı!**

Ekim ayının tüm ödülleri ilk 10 kişiye bahşiş olarak gönderildi. :pink_blossom:

${list}

Bildirimlerini ve cüzdanını kontrol et 🎉
Kasım çoktan başladı. Gönderi paylaşarak, yorum yaparak, yeniden paylaşarak, alıntılayarak ve arkadaşlarını Premium'a davet ederek HP kazan. İlk 10 kişi yine GHO kazanıyor.`;

    for (const core of [nodeCore, edgeCore]) {
      // Ranks, handles and amounts travel unchanged by contract. Leaving the
      // last segment of `@lens/example` behind made ten handles read as ten
      // words of English prose, so the whole post was refused.
      expect(core.isProseLikeContent(list)).toBe(false);
      expect(core.hasUntranslatedProse(translated, source, "tr")).toBe(false);
    }
  });

  test("a bullet list of brand names is not untranslated prose", () => {
    const source = `${STOCK_POST_HEADLINE}\n\n${STOCK_LIST}`;
    const translated = `:pink_blossom: BÜYÜK HABER: Securitize, Solana'da 13 yeni tokenize hisse senedi için işlem başlatıyor.\n\nSecuritize'ın eklediği 13 hisse senedi şunlar:\n\n${STOCK_LIST}`;

    for (const core of [nodeCore, edgeCore]) {
      // "• Salesforce $CRM" is a label: the model copies it because the correct
      // translation of a brand name is the brand name. Reading that copy as a
      // missed paragraph refused the whole post, so the reader lost the two
      // paragraphs that had translated fine.
      expect(core.isLabelList(STOCK_LIST)).toBe(true);
      expect(core.hasUntranslatedProse(translated, source, "tr")).toBe(false);
    }
  });

  test("a bullet list of sentences still counts as untranslated prose", () => {
    const list = `• The company announced record profits this quarter
• Shares rose sharply after the open
• Analysts expect the run to continue`;
    const source = `${STOCK_POST_HEADLINE}\n\n${list}`;
    const translated = `:pink_blossom: BÜYÜK HABER: Securitize, Solana'da 13 yeni tokenize hisse senedi için işlem başlatıyor.\n\n${list}`;

    for (const core of [nodeCore, edgeCore]) {
      expect(core.isLabelList(list)).toBe(false);
      expect(core.hasUntranslatedProse(translated, source, "tr")).toBe(true);
    }
  });

  test("protects CamelCase product names as brand placeholders", async () => {
    const source = "**Submitting Hey to Stocks Maxxing on BuildonBase📈**";
    const capturedSegments: string[][] = [];

    const result = await edgeCore.translatePreservingStructure(
      source,
      "Turkish",
      "tr",
      async (segments) => {
        capturedSegments.push(segments);

        return {
          segments: [
            "**⟦B0|BuildonBase⟧ üzerinde Hey'i Stocks Maxxing'e gönderiyorum⟦E0⟧**"
          ],
          sourceLocale: "en"
        };
      }
    );

    expect(capturedSegments).toEqual([
      ["**Submitting Hey to Stocks Maxxing on ⟦B0|BuildonBase⟧⟦E0⟧**"]
    ]);
    expect(result.degraded).toBe(false);
    expect(result.translatedContent).toBe(
      "**BuildonBase üzerinde Hey'i Stocks Maxxing'e gönderiyorum📈**"
    );
  });
});
