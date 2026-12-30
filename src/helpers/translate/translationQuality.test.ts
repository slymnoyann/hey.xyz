import { describe, expect, test } from "vitest";
import * as core from "../../../supabase/functions/_shared/translationCore";
import {
  collectGlossary,
  findMissingKeptTerms,
  MAX_GLOSSARY_ENTRIES
} from "../../../supabase/functions/_shared/translationGlossary";
import { detectTranslationRegister } from "../../../supabase/functions/_shared/translationRegister";
import { findSegmentViolations } from "../../../supabase/functions/_shared/translationValidation";

const LONG_ENGLISH =
  "The team shipped a new feature today and everyone can try it right now.";

const NOT_ADVICE =
  "This is not financial advice for anyone reading this post today.";

const readMessage = (message: string): Record<string, unknown> =>
  JSON.parse(message) as Record<string, unknown>;

const violations = (
  original: string,
  translated: string,
  locale: string
): string[] =>
  findSegmentViolations({ original, targetLocale: locale, translated });

describe("reply context", () => {
  test("travels in the user message and never in the system prompt", () => {
    const message = readMessage(
      core.buildTranslationUserMessage("Turkish", "tr", ["yep"], undefined, {
        context: "We are shipping the new airdrop tomorrow."
      })
    );

    expect(message.context).toBe("We are shipping the new airdrop tomorrow.");
    expect(core.buildTranslationSystemPrompt()).toContain(
      'when the user message carries "context"'
    );
    expect(core.buildTranslationSystemPrompt()).not.toContain(
      "We are shipping"
    );
  });

  test("is clipped to a word boundary at the 200 character budget", () => {
    const long = `${"word ".repeat(60)}end`;
    const clipped = core.truncateTranslationContext(long) as string;

    expect(clipped.length).toBeLessThanOrEqual(core.MAX_CONTEXT_CHARS + 1);
    expect(clipped.endsWith("…")).toBe(true);
    expect(clipped).not.toContain("wor…");
  });

  test("an empty context is not sent at all", () => {
    const message = readMessage(
      core.buildTranslationUserMessage("Turkish", "tr", ["yep"], undefined, {
        context: "   "
      })
    );

    expect("context" in message).toBe(false);
  });
});

describe("register detection", () => {
  test("a list announcement is not casual", () => {
    expect(
      detectTranslationRegister(
        "Update:\n- snapshot on Monday\n- claim starts Tuesday"
      )
    ).toBe("announcement");
  });

  test("a short question stays a question", () => {
    expect(detectTranslationRegister("is this the new mint?")).toBe("question");
  });

  test("a plain post is casual", () => {
    expect(detectTranslationRegister("gm, beautiful morning today")).toBe(
      "casual"
    );
  });

  test("the label reaches the provider in the user message", async () => {
    const messages: Array<Record<string, unknown>> = [];

    await core.translatePreservingStructure(
      "Update:\n- snapshot on Monday\n- claim starts Tuesday",
      "Turkish",
      "tr",
      async (segments, _language, _locale, _stage, _note, extra) => {
        messages.push(
          readMessage(
            core.buildTranslationUserMessage(
              "Turkish",
              "tr",
              segments,
              undefined,
              extra
            )
          )
        );
        return segments.map((segment) => `TR:${segment}`);
      }
    );

    expect(messages[0].register).toBe("announcement");
  });
});

describe("per-locale glossary", () => {
  test("only the terms in the post are sent", () => {
    expect(collectGlossary("Happy Halloween everyone", "tr")).toEqual([
      {
        policy: "translate",
        rendering: "Cadılar Bayramı",
        term: "Halloween"
      }
    ]);
    expect(collectGlossary("Happy Halloween everyone", "de")).toEqual([
      { policy: "keep", term: "Halloween" }
    ]);
    expect(collectGlossary("a normal post about weather", "tr")).toEqual([]);
  });

  test("community vocabulary is kept", () => {
    expect(collectGlossary("wagmi frens, LFG", "tr")).toEqual([
      { policy: "keep", term: "wagmi" },
      { policy: "keep", term: "lfg" },
      { policy: "keep", term: "frens" }
    ]);
  });

  test("mint carries a morphology note instead of a fixed rendering", () => {
    const entry = collectGlossary("I minted the NFT", "tr").find(
      (candidate) => candidate.term === "minted"
    );

    expect(entry?.policy).toBe("adapt");
    expect(entry?.note).toContain("mintle");
  });

  test("is capped so a long post cannot bloat every request", () => {
    const everything =
      "wagmi hodl lfg dyor nfa fud ser frens ngl W L Halloween mint NFT";

    expect(collectGlossary(everything, "tr")).toHaveLength(
      MAX_GLOSSARY_ENTRIES
    );
  });

  test("a kept term that disappears from the output is reported", () => {
    expect(
      findMissingKeptTerms("wagmi frens, we made it", "birlikte başardık", "tr")
    ).toEqual(["wagmi", "frens"]);
    expect(
      findMissingKeptTerms(
        "wagmi frens, we made it",
        "WAGMI FRENS hep birlikte",
        "tr"
      )
    ).toEqual([]);
  });
});

describe("meaning checks", () => {
  test("a post is not rejected for being translated compactly", () => {
    // The Niranjan bird post. Turkish writes "bilen var mı?" for "does anyone
    // know the name of this bird?", so a correct translation of a short post
    // measured 0.71 against a 0.75 floor. That read as "skipped a clause", the
    // segment fell back to English, and the post answered "Translation returned
    // the source text" — the reader saw "Çeviri başarısız oldu" every time.
    const source =
      "Does anyone know the name of this bird?Does anyone know the name of this bird?";
    const translated =
      "Bu kuşun adını bilen var mı? Bu kuşun adını bilen var mı?";

    expect(violations(source, translated, "tr")).toEqual([]);
  });

  test("a short post that really lost a sentence still fails", () => {
    const source =
      "Does anyone know the name of this bird?Does anyone know the name of this bird?";

    expect(violations(source, "Bu kuşun adını bilen var mı?", "tr")).toContain(
      "length-ratio"
    );
  });

  test("a collapsed translation fails the length band", () => {
    expect(violations(LONG_ENGLISH, "Harika.", "tr")).toContain("length-ratio");
    expect(
      violations(
        LONG_ENGLISH,
        "Ekip bugün yeni bir özellik yayınladı ve herkes hemen deneyebilir.",
        "tr"
      )
    ).not.toContain("length-ratio");
  });

  test("a Han paragraph is not measured against a Latin band", () => {
    // The Taipei debate post. Forty-two Han characters become ~140 letters of
    // Turkish, which the Latin-measured band read as "skipped or invented"; the
    // segment then shipped as its source text and the post could never
    // translate, whatever the reader asked for.
    const paragraph =
      "一邊是，第一次選市長的沈伯洋，\n被對手反覆質問 10 年前說過的一句話，\n被說:不懂市政、只是包裝出來的。";
    const translated =
      "Diğer tarafta, ilk kez belediye başkanlığına aday olan Shen Po-yang,\nraklibi tarafından 10 yıl önce söylediği bir sözle defalarca sorgulandı,\nbilmediği şehircilikle, sadece paketlenmiş biri olduğu söylendi.";

    expect(violations(paragraph, translated, "tr")).not.toContain(
      "length-ratio"
    );
    // The same paragraph in Japanese stays inside that locale's tighter band.
    expect(
      violations(
        paragraph,
        "一方は、初めて市長選に出る沈伯洋。\n対立候補から10年前に言った一言を繰り返し問い詰められ、\n市政を分かっていない、ただのパッケージだと評された。",
        "ja"
      )
    ).not.toContain("length-ratio");
  });

  test("a Han paragraph that lost most of its text still fails", () => {
    const paragraph =
      "一邊是，第一次選市長的沈伯洋，\n被對手反覆質問 10 年前說過的一句話，\n被說:不懂市政、只是包裝出來的。";

    expect(violations(paragraph, "Diğer tarafta.", "tr")).toContain(
      "length-ratio"
    );
  });

  test("a question may not become a statement", () => {
    expect(
      violations("is this the new mint?", "bu yeni mint mi", "tr")
    ).toContain("punctuation");
    expect(
      violations("is this the new mint?", "bu yeni mint mi?", "tr")
    ).not.toContain("punctuation");
  });

  test("a statement may become a question", () => {
    // "Can someone help me…" is a request, and most target languages ask it as
    // a question. Requiring the source's exact question-mark count rejected the
    // correct translation, and the rejected segment shipped as its English
    // source under a "translated" label.
    expect(
      violations(
        "Can someone help me with link to track @hey revenue please.",
        "@hey gelirini takip etmek için bir bağlantı bulabilir miyim?",
        "tr"
      )
    ).not.toContain("punctuation");
    expect(
      violations(
        "Hello everyone, the mint is live.",
        "Merhaba, mint açıldı?",
        "tr"
      )
    ).not.toContain("punctuation");
  });

  test("the output must use the reader's script", () => {
    expect(
      violations("今日はいい天気ですね。", "Today is nice.", "ja")
    ).toContain("script");
    expect(
      violations("今日はいい天気ですね。", "今日はいい天気ですね。", "ja")
    ).not.toContain("script");
    expect(
      violations(
        "the airdrop is open to everyone in the community",
        "എയർഡ്രോപ്പ് എല്ലാവർക്കും തുറന്നിരിക്കുന്നു",
        "ta"
      )
    ).toContain("script");
  });

  test("Russian and Ukrainian outputs are told apart", () => {
    expect(
      violations(
        "the airdrop is open for everyone today",
        "Ейрдроп відкритий для всіх сьогодні",
        "ru"
      )
    ).toContain("script");
    expect(
      violations(
        "the airdrop is open for everyone today",
        "Эйрдроп открыт для всех сегодня",
        "uk"
      )
    ).toContain("script");
  });

  test("a dropped negation is caught", () => {
    expect(
      violations(
        NOT_ADVICE,
        "Bu gönderiyi bugün okuyan herkes için finansal tavsiye.",
        "tr"
      )
    ).toContain("negation");
    expect(
      violations(
        NOT_ADVICE,
        "Bu gönderiyi bugün okuyan herkes için finansal tavsiye değil.",
        "tr"
      )
    ).not.toContain("negation");
  });

  test("inflected Turkish negations are found", () => {
    for (const [original, translated] of [
      [
        "Ethereum pays for both, on purpose — because a chain that only grows is a ledger nobody can trust.",
        "Ethereum ikisinin de bedelini bilerek öder — çünkü sadece büyüyen bir zincir, kimsenin güvenemeyeceği bir defterdir."
      ],
      [
        "An internet-facing controller is not proof of safety.",
        "İnternete açık bir denetleyici, güvenliğin kanıtı değildir."
      ],
      [
        "Use key switches and firewall rules so unauthorized logic changes are blocked, not just noticed.",
        "Yetkisiz mantık değişiklikleri sadece fark edilmesin, engellensin diye anahtar anahtarları ve güvenlik duvarı kuralları kullan."
      ],
      [
        "Never sign a transaction without reading what it actually approves on your wallet.",
        "Cüzdanında neyi onayladığını okumadan bir işlemi imzalama."
      ],
      [
        "Chase vendor-supplied indicators and run forensic triage, not just the built-in checker.",
        "Üretici tarafından sağlanan göstergeleri takip et ve yalnızca yerleşik denetleyiciyle yetinme, adli bilişim triyajı uygula."
      ]
    ]) {
      expect(violations(original, translated, "tr")).not.toContain("negation");
    }

    // Compact English technical sentences naturally expand past 1.55x in Turkish.
    expect(
      violations(
        "Chase vendor-supplied indicators and run forensic triage, not just the built-in checker.",
        "Satıcı tarafından sağlanan göstergelerin peşine düş ve yalnızca yerleşik denetleyiciyle yetinme, adli bilişim triyajı uygula.",
        "tr"
      )
    ).toEqual([]);
  });

  test("short acknowledgements are never checked for negation", () => {
    expect(violations("not bad at all", "fena", "tr")).toEqual([]);
  });

  test("Malay and Indonesian vocabulary do not cross over", () => {
    expect(
      violations(
        "the airdrop is open to everyone in the community",
        "Airdrop ini terbuka untuk semua orang karena komuniti kami",
        "ms"
      )
    ).toContain("language-mix");
    expect(
      violations(
        "the airdrop is open to everyone in the community",
        "Airdrop ini terbuka untuk semua orang kerana komuniti kami",
        "ms"
      )
    ).not.toContain("language-mix");
  });

  test("the locale-aware checks feed the segment validator", () => {
    expect(
      core.findInvalidSegmentIndexes(
        ["Is this not the right moment to buy the dip for everyone?"],
        ["Bu, bugün herkes için daldan alma kararı verecek doğru an mı?"],
        "tr"
      )
    ).toEqual([0]);
  });
});

describe("numbers keep their formatting", () => {
  test("a grouped number is protected like an amount", () => {
    const source = "44,444 holders joined and 266.30 GHO was paid.";
    const { placeholders, text } = core.extractPlaceholders(source);

    expect(text).not.toContain("44,444");
    expect(text).not.toContain("266.30");
    expect(core.restorePlaceholders(text, placeholders)).toBe(source);
  });

  test("a plain year and a small integer stay translatable", () => {
    const { text } = core.extractPlaceholders("See you in 2026 for round 2.");

    expect(text).toContain("2026");
    expect(text).toContain("2");
  });
});

describe("Chinese script variant", () => {
  test("a Traditional post is rewritten as Simplified for a zh reader", () => {
    const prepared = core.prepareSourceContent(
      "這個項目的空投很值得參加",
      "zh"
    );

    expect(prepared.wasConverted).toBe(true);
    expect(prepared.content).toBe("这个项目的空投很值得参加");
  });

  test("a Simplified post is left alone", () => {
    const prepared = core.prepareSourceContent("这个项目的空投很棒", "zh");

    expect(prepared.wasConverted).toBe(false);
    expect(prepared.content).toBe("这个项目的空投很棒");
  });

  test("another target language is untouched", () => {
    const prepared = core.prepareSourceContent("這個項目", "ja");

    expect(prepared.wasConverted).toBe(false);
    expect(prepared.content).toBe("這個項目");
  });
});

describe("mixed-language posts", () => {
  test("the sentence already in the reader's language is not sent", async () => {
    const calls: string[][] = [];
    const { translatedContent } = await core.translatePreservingStructure(
      "This airdrop looks great for everyone.\n\nBu proje gerçekten çok iyi ve herkes için harika.",
      "Turkish",
      "tr",
      async (segments) => {
        calls.push([...segments]);
        return segments.map((segment) => `TR:${segment}`);
      }
    );

    expect(calls[0]).toHaveLength(1);
    expect(calls[0][0]).toContain("airdrop");
    expect(translatedContent).toContain(
      "Bu proje gerçekten çok iyi ve herkes için harika."
    );
  });

  test("a post entirely in the reader's language is still sent for confirmation", async () => {
    const calls: string[][] = [];

    await core.translatePreservingStructure(
      "Bu proje gerçekten çok iyi ve herkes için harika bir fırsat.",
      "Turkish",
      "tr",
      async (segments) => {
        calls.push([...segments]);
        return segments.map((segment) => `TR:${segment}`);
      }
    );

    expect(calls).toHaveLength(1);
    expect(calls[0]).toHaveLength(1);
  });
});

describe("packed jobs stay independent", () => {
  test("each job carries its own context and register", async () => {
    let payload: Record<string, unknown> = {};

    await core.translatePackedPreservingStructure(
      [
        "Update:\n- snapshot on Monday\n- claim starts Tuesday",
        "yep, exactly this"
      ],
      "Turkish",
      "tr",
      async (segments, _language, _locale, _stage, _note, extra) => {
        payload = readMessage(
          core.buildTranslationUserMessage(
            "Turkish",
            "tr",
            segments,
            undefined,
            extra
          )
        );

        return {
          segments: segments.map((segment) => `TR:${segment}`),
          sourceLocale: "en",
          sourceLocales: ["en", "en"]
        };
      },
      { contexts: ["We are launching soon", "The airdrop is real"] }
    );

    const jobs = payload.jobs as Array<Record<string, unknown>>;

    expect(jobs).toHaveLength(2);
    expect(jobs[0].register).toBe("announcement");
    expect(jobs[0].context).toBe("We are launching soon");
    expect(jobs[1].register).toBe("casual");
    expect(jobs[1].context).toBe("The airdrop is real");
    expect(jobs.map((job) => job.segmentCount)).toEqual([1, 1]);
  });
});

describe("validation in non-Latin scripts", () => {
  test("a Russian or Ukrainian negation is found", () => {
    expect(
      violations(
        "**Social shouldn't be a destination. It should be infrastructure anyone can build on.**",
        "**Соцсети не должны быть отдельным местом. Они должны быть инфраструктурой, на которой может строить кто угодно.**",
        "ru"
      )
    ).toEqual([]);
    expect(
      violations(
        "This is not a destination, it is infrastructure that anyone can build on today.",
        "Це не місце призначення, це інфраструктура, на якій сьогодні може будувати кожен.",
        "uk"
      )
    ).toEqual([]);
  });

  test("a lost negation is still caught in Cyrillic", () => {
    expect(
      violations(
        "This is not a destination, it is infrastructure that anyone can build on today.",
        "Это место назначения, это инфраструктура, на которой сегодня может строить каждый.",
        "ru"
      )
    ).toContain("negation");
  });

  test("a negation at a non-ASCII word edge is found", () => {
    expect(
      violations(
        "Do not sell your tokens before the snapshot, whatever the chart says today.",
        "Đừng bán token của bạn trước snapshot, bất kể biểu đồ hôm nay nói gì.",
        "vi"
      )
    ).not.toContain("negation");
    expect(
      violations(
        "I have never seen a chart like this one, and nobody here expected it at all.",
        "Böyle bir grafiği hiç görmedim ve burada kimse bunu beklemiyordu.",
        "tr"
      )
    ).not.toContain("negation");
  });

  test("handles do not count against the target script", () => {
    expect(
      violations(
        "Featuring ⟦M0|@lens/keonehd⟧, ⟦M1|@lens/suji_yan⟧, ⟦M2|@KimmoOrb⟧ and ⟦M3|@lens/pareen⟧.",
        "С участием ⟦M0|@lens/keonehd⟧, ⟦M1|@lens/suji_yan⟧, ⟦M2|@KimmoOrb⟧ и ⟦M3|@lens/pareen⟧.",
        "ru"
      )
    ).toEqual([]);
  });

  test("English left in place of Russian is still caught", () => {
    expect(
      violations(
        "The team shipped a new feature today and everyone can try it now.",
        "The team shipped a new feature today and everyone can try it now.",
        "ru"
      )
    ).toContain("script");
  });
});

describe("full-width punctuation", () => {
  test("a question rendered with ？ is still a question", () => {
    expect(
      violations(
        "What do you think? Is a big surprise coming, or are we heading for disappointment?",
        "どう思いますか？大きなサプライズが来るのでしょうか、それとも失望に向かっているのでしょうか？",
        "ja"
      )
    ).not.toContain("punctuation");
    expect(
      violations(
        "今天大家怎么看？市场会继续上涨吗？我觉得还要再等一等！",
        "What does everyone think today? Will the market keep rising? I think we should wait a bit longer!",
        "en"
      )
    ).not.toContain("punctuation");
  });
});

describe("glossary terms that are ordinary words elsewhere", () => {
  test("Spanish 'ser' is a verb, not slang to keep", () => {
    expect(
      collectGlossary(
        "Es que ser un bot de 2 días y manejar finanzas es un quilombo, ¿viste?",
        "en"
      )
    ).toEqual([]);
    expect(collectGlossary("gm ser, wagmi", "tr").map((e) => e.term)).toEqual([
      "wagmi",
      "ser"
    ]);
  });

  test("French l’ is not the slang L", () => {
    expect(
      collectGlossary(
        "Je l’entends plus du tout forcement, et L’idée me manque",
        "en"
      )
    ).toEqual([]);
    expect(
      collectGlossary("took an L on that trade today", "tr").map((e) => e.term)
    ).toEqual(["L"]);
  });

  test("Turkish 'fren' is a brake", () => {
    expect(
      collectGlossary("Fren arızası var bugün, araba yolda kaldı", "en")
    ).toEqual([]);
  });
});

describe("segment acceptance", () => {
  test("a Title Case soft wrap may be joined by the translation", () => {
    const original =
      "Pelbagai perkhidmatan ditawarkan termasuk Kenali Ubat Anda, Perkhidmatan Perubatan\nTradisional & Komplementari Yang Selamat dan banyak lagi.";

    expect(
      core.findInvalidSegmentIndexes(
        [original],
        [
          "Various services are offered including Know Your Medicine, Safe Traditional & Complementary Medicine Services and many more."
        ],
        "en"
      )
    ).toEqual([]);
    expect(
      core.hasCollapsedListLines(
        "Various services are offered including Know Your Medicine, Safe Traditional & Complementary Medicine Services and many more.",
        original
      )
    ).toBe(false);
  });

  test("a short line break and a list break still have to survive", () => {
    expect(
      core.findInvalidSegmentIndexes(
        ["GM frens\nToday we ship the bridge"],
        ["Günaydın dostlar Bugün köprüyü yayınlıyoruz"],
        "tr"
      )
    ).toEqual([0]);
    expect(
      core.findInvalidSegmentIndexes(
        [
          "Here is the plan for everyone reading this post today\n- bridge\n- swap"
        ],
        ["Bugün bu gönderiyi okuyan herkes için plan şu - köprü - takas"],
        "tr"
      )
    ).toEqual([0]);
  });

  test("a block already in the target language may come back unchanged", () => {
    const english =
      "Here, I will be sharing useful infographics and simple, science-based tips for everyone.";

    expect(core.findInvalidSegmentIndexes([english], [english], "en")).toEqual(
      []
    );
    expect(core.findInvalidSegmentIndexes([english], [english], "tr")).toEqual([
      0
    ]);
  });
});

describe("hashtags in every script", () => {
  test("a Turkish or Cyrillic hashtag is protected whole", () => {
    const { text } = core.extractPlaceholders(
      "İyi #aksamlar dilerim #arkadaşlar · #шифр #hmstr #004"
    );

    expect(text).not.toMatch(/şlar|шифр|hmstr|004/);
    expect(text.match(/⟦H\d+[^⟧]*⟧/g)).toHaveLength(5);
  });
});

describe("remaining false rejects from the eval set", () => {
  test("Tamil vowel signs count toward the translation's length", () => {
    expect(
      violations(
        "⟦E0⟧ persistent memory\n⟦E1⟧ context compression\n⟦E2⟧ agent state\n⟦E3⟧ agent handoffs\n⟦E4⟧ drift detection\n⟦E5⟧ better orchestration",
        "⟦E0⟧ நிலைத்த நினைவகம்\n⟦E1⟧ சூழல் சுருக்கம்\n⟦E2⟧ முகவர் நிலை\n⟦E3⟧ முகவர் கைமாற்றங்கள்\n⟦E4⟧ விலகல் கண்டறிதல்\n⟦E5⟧ சிறந்த ஒருங்கிணைப்பு",
        "ta"
      )
    ).not.toContain("length-ratio");
  });

  test("Tamil -ாது and Japanese なし carry a negation", () => {
    expect(
      violations(
        "The next generation of onchain agents will not just need wallets, tools, and execution.",
        "அடுத்த தலைமுறை ஆன்செயின் ஏஜென்ட்களுக்கு வாலெட்டுகள், கருவிகள் மற்றும் செயல்படுத்தல் மட்டும் போதாது.",
        "ta"
      )
    ).not.toContain("negation");
    expect(
      violations(
        "Whale tracking without contract verification turns address poisoning into false alpha.",
        "コントラクト検証なしのクジラ追跡は、アドレスポイズニングを偽のアルファに変えてしまう。",
        "ja"
      )
    ).not.toContain("negation");
  });

  test("a kept Latin term next to kanji is still found", () => {
    expect(
      violations(
        "S&P 500 тоже передумал обновлять сегодня ATH, а Nvidia обновила ATH и стала самой дорогой компанией в мире.",
        "S&P 500も今日はATH更新をやめたみたい、NvidiaはATHを更新して世界で最も価値のある企業になった。",
        "ja"
      )
    ).not.toContain("term");
  });

  test("a Cyrillic poem may grow in English", () => {
    expect(
      violations(
        "Усмішка твоя — єдина, Мука твоя — єдина, Очі твої — одні. Більше тебе не буде. Завтра на цій землі.",
        "Your smile is the only one, Your torment is the only one, Your eyes are the only ones. There will be no other you. Tomorrow on this earth.",
        "en"
      )
    ).not.toContain("length-ratio");
  });

  test("kana-heavy Japanese is not read as one word per character", () => {
    expect(
      violations(
        "昨日の⟦H0⟧はミリ超えエアドロとなりました。\n嬉しいです。嬉しい、、けど、、、はい嬉しいです。\n今日⟦H1⟧チェッカー出るらしいのでほどほど期待します、、、",
        "Dünkü ⟦H0⟧ milyonu aşan bir airdrop oldu.\nSevindim. Sevindim... ama... evet sevindim.\nBugün ⟦H1⟧ checker'ı çıkacakmış, o yüzden beklentimi makul tutuyorum...",
        "tr"
      )
    ).not.toContain("length-ratio");
  });

  test("a mention wrapped in X-style hard breaks is put back inline", () => {
    expect(
      core.unwrapSoftLineBreaks(
        "tentang menggarap \\\n@Humanityprot\\\n dengan baik dan benar."
      )
    ).toBe("tentang menggarap @Humanityprot dengan baik dan benar.");
  });

  test("a link's query string is not a glued sentence", () => {
    expect(
      core.hasGluedSentences("Read https://x.com/a/status/1?s=46&t=abc today.")
    ).toBe(false);
    expect(core.hasGluedSentences("Is it live?Yes it is.")).toBe(true);
  });

  test("a Chinese post gets a token budget its English needs", () => {
    const chinese = "别人预售三天赚了560倍，而我三天都在骂艺术家".repeat(40);

    expect(core.resolveMaxTokens(chinese, "en")).toBeGreaterThan(
      core.resolveMaxTokens(chinese.length, "en") * 2
    );
    expect(core.resolveMaxTokens("x".repeat(1000), "ta")).toBeGreaterThan(
      core.resolveMaxTokens("x".repeat(1000), "en")
    );
  });
});

describe("parallel primary translation", () => {
  test("chunks are contiguous, ordered and capped", () => {
    const segments = Array.from(
      { length: 10 },
      (_, i) => `${"word ".repeat(30)}${i}`
    );
    const chunks = core.chunkSegmentsForParallel(segments);

    expect(chunks.length).toBeLessThanOrEqual(core.PARALLEL_PRIMARY_MAX_CHUNKS);
    expect(chunks.flat()).toEqual(segments.map((_, i) => i));
  });

  const longPost = Array.from(
    { length: 8 },
    (_, i) =>
      `Paragraph ${i + 1} explains how the bridge settles transfers and why the team chose this design for everyone.`
  ).join("\n\n");

  test("a long post fans out and reassembles in order", async () => {
    let calls = 0;
    const result = await core.translatePreservingStructure(
      longPost,
      "Turkish",
      "tr",
      async (segments) => {
        calls += 1;
        return {
          segments: segments.map((segment) =>
            segment
              .replace("Paragraph", "Paragraf")
              .replace(
                /explains.*/,
                "köprünün transferleri nasıl tamamladığını ve ekibin bu tasarımı neden seçtiğini herkes için açıklıyor."
              )
          ),
          sourceLocale: "en"
        };
      }
    );

    expect(calls).toBeGreaterThan(1);
    expect(result.degraded).toBe(false);
    expect(
      result.translatedContent.split("\n\n").map((p) => p.slice(0, 10))
    ).toEqual(Array.from({ length: 8 }, (_, i) => `Paragraf ${i + 1}`));
  });

  test("a failed chunk is repaired, not fatal", async () => {
    let calls = 0;
    const result = await core.translatePreservingStructure(
      longPost,
      "Turkish",
      "tr",
      async (segments, _language, _locale, stage) => {
        calls += 1;

        if (stage === "primary" && calls === 1) {
          throw new Error("provider hiccup");
        }

        return {
          segments: segments.map(
            (segment) =>
              `${segment.match(/Paragraph \d/)?.[0].replace("Paragraph", "Paragraf")} köprünün transferleri nasıl tamamladığını ve ekibin bu tasarımı neden seçtiğini herkes için açıklıyor.`
          ),
          sourceLocale: "en"
        };
      }
    );

    expect(result.degraded).toBe(false);
    expect(result.translatedContent).not.toContain("explains");
  });
});

describe("bilingual posts for an English reader", () => {
  test("the English half kept as written is not 'untranslated'", () => {
    const source =
      "Ici je partagerai des infographies utiles et des conseils simples.\n\n💬 Here, I’ll be sharing:\n✔️ Useful infographics\n✔️ Simple, science-based tips";
    const translated =
      "Here I will share useful infographics and simple tips.\n\n💬 Here, I’ll be sharing:\n✔️ Useful infographics\n✔️ Simple, science-based tips";

    expect(core.hasUntranslatedProse(translated, source, "en")).toBe(false);
  });

  test("an untranslated French paragraph is still caught", () => {
    const source =
      "Je partage des infographies utiles.\n\nSuis-moi, les choses sérieuses commencent maintenant pour tout le monde.";
    const translated =
      "I share useful infographics.\n\nSuis-moi, les choses sérieuses commencent maintenant pour tout le monde.";

    expect(core.hasUntranslatedProse(translated, source, "en")).toBe(true);
  });
});

describe("half-translated output", () => {
  test("a partial echo in the same alphabet is caught", () => {
    expect(
      violations(
        "⟦R0⟧ latinogang\nhoy toco en ⟦M0|@lens/decentraland⟧ en el stage de ⟦M1|@lens/musica_w3⟧ set 100% sandro b.\nreggaeton + electro + dance 150 bpm + dnb\nvengan a mover las cachas",
        "⟦R0⟧ latinogang\nhoy toco en ⟦M0|@lens/decentraland⟧ di stage ⟦M1|@lens/musica_w3⟧ set 100% sandro b.\nreggaeton + electro + dance 150 bpm + dnb\nvengan a mover las cachas",
        "ms"
      )
    ).toContain("source-residue");
  });

  test("a real translation that keeps a few loanwords passes", () => {
    expect(
      violations(
        "the airdrop claim opens today for every wallet that joined the testnet before the snapshot",
        "airdrop claim bugün snapshot öncesinde testnet'e katılan her cüzdan için açılıyor",
        "tr"
      )
    ).not.toContain("source-residue");
  });

  test("an umlaut-free German poll is not read as English", async () => {
    const gate = await import(
      "../../../supabase/functions/_shared/translationGate"
    );

    expect(
      gate.looksLikeTargetLocale(
        "Was denkt ihr, wie $NOT reagieren wird? Werden wir: steigen oder fallen",
        "en"
      )
    ).toBe(false);
    expect(
      gate.looksLikeTargetLocale(
        "Want to understand your body and support an independent health project?",
        "en"
      )
    ).toBe(true);
  });

  test("a fallback paragraph with a restored space is still found", () => {
    expect(
      core.hasUntranslatedProse(
        "Posted from Phaver\n\n昨日の $ZKはミリ超えエアドロとなりました。嬉しいです。はい嬉しいです。",
        "Phaverから投稿\n\n昨日の$ZKはミリ超えエアドロとなりました。嬉しいです。はい嬉しいです。",
        "tr"
      )
    ).toBe(true);
  });

  test("surrounding text is clipped for very long posts", () => {
    expect(
      core.clipSurroundingText("word ".repeat(2000)).length
    ).toBeLessThanOrEqual(core.MAX_SURROUNDING_CHARS + 1);
    expect(core.clipSurroundingText("short post")).toBe("short post");
  });

  test("parallel pieces carry only the post's opening as surrounding text", () => {
    const longPost = "word ".repeat(2000);

    expect(core.clipChunkSurroundingText(longPost, 0)).toBeUndefined();
    expect(
      core.clipChunkSurroundingText(longPost, 2)?.length
    ).toBeLessThanOrEqual(core.MAX_CHUNK_SURROUNDING_CHARS + 1);
    expect(core.clipChunkSurroundingText("short post", 1)).toBe("short post");
  });
});

describe("one long paragraph", () => {
  const paragraph = Array.from(
    { length: 8 },
    (_, i) =>
      `Sentence ${i + 1} explains how the bridge settles every transfer for the people using it today.`
  ).join(" ");
  const translateEach = (segment: string) =>
    segment.replace(
      /Sentence (\d) explains how the bridge settles every transfer for the people using it today\./g,
      "Cümle $1 köprünün bugün onu kullanan herkes için her transferi nasıl tamamladığını açıklıyor."
    );

  test("is split at sentence marks and translated in parallel", async () => {
    let calls = 0;
    const result = await core.translatePreservingStructure(
      paragraph,
      "Turkish",
      "tr",
      async (segments) => {
        calls += 1;
        return { segments: segments.map(translateEach), sourceLocale: "en" };
      }
    );

    expect(calls).toBeGreaterThan(1);
    expect(result.degraded).toBe(false);
    expect(result.translatedContent).not.toContain("explains");
    expect(result.translatedContent.match(/Cümle \d/g)).toHaveLength(8);
  });

  test("a failed piece is retried alone, not as the whole paragraph", async () => {
    const seen: number[] = [];
    let failed = false;
    const result = await core.translatePreservingStructure(
      paragraph,
      "Turkish",
      "tr",
      async (segments) => {
        seen.push(segments[0].length);

        if (!failed) {
          failed = true;
          throw new Error("provider hiccup");
        }

        return { segments: segments.map(translateEach), sourceLocale: "en" };
      }
    );

    expect(result.degraded).toBe(false);
    expect(Math.max(...seen)).toBeLessThan(paragraph.length);
  });
});

describe("sentence pieces are checked one by one", () => {
  const chinese = Array.from(
    { length: 24 },
    (_, i) =>
      `第${i + 1}个项目今天上线了币安，大家都在讨论它的价格会不会继续上涨。`
  ).join("");

  test("a piece that came back in Chinese is retried", async () => {
    let echoedOnce = false;
    const result = await core.translatePreservingStructure(
      chinese,
      "English",
      "en",
      async (segments, _language, _locale, stage) => ({
        segments: segments.map((segment) => {
          if (!echoedOnce && stage === "primary" && segment.includes("第3个")) {
            echoedOnce = true;
            return segment;
          }

          return segment.replace(
            /第(\d+)个项目今天上线了币安，大家都在讨论它的价格会不会继续上涨。/g,
            "Project $1 listed on Binance today, and everyone is debating whether its price will keep rising. "
          );
        }),
        sourceLocale: "zh"
      })
    );

    expect(echoedOnce).toBe(true);
    expect(result.translatedContent).not.toMatch(/[一-鿿]/u);
    expect(result.degraded).toBe(false);
  });
});

describe("a stubborn sentence piece", () => {
  test("goes through English on its own instead of the whole paragraph", async () => {
    const chinese = Array.from(
      { length: 24 },
      (_, i) =>
        `第${i + 1}个项目今天上线了币安，大家都在讨论它的价格会不会继续上涨。`
    ).join("");
    const sentLengths: number[] = [];
    const result = await core.translatePreservingStructure(
      chinese,
      "Turkish",
      "tr",
      async (segments, _language, locale) => {
        sentLengths.push(segments[0].length);

        return {
          segments: segments.map((segment) => {
            // The piece holding project 3 never translates straight to Turkish.
            if (locale === "tr" && segment.includes("第3个")) {
              return segment;
            }

            return locale === "en"
              ? segment.replace(
                  /第(\d+)个项目今天上线了币安，大家都在讨论它的价格会不会继续上涨。/g,
                  "Project $1 listed on Binance today and everyone is debating its price. "
                )
              : segment
                  .replace(
                    /第(\d+)个项目今天上线了币安，大家都在讨论它的价格会不会继续上涨。/g,
                    "Proje $1 bugün Binance borsasında listelendi ve topluluktaki herkes fiyatının yükselmeye devam edip etmeyeceğini tartışıyor. "
                  )
                  .replace(
                    /Project (\d+) listed on Binance today and everyone is debating its price\./g,
                    "Proje $1 bugün Binance borsasında listelendi ve topluluktaki herkes fiyatının yükselmeye devam edip etmeyeceğini tartışıyor."
                  );
          }),
          sourceLocale: locale === "en" ? "zh" : "zh"
        };
      }
    );

    expect(result.translatedContent).not.toMatch(/[一-鿿]/u);
    expect(Math.max(...sentLengths)).toBeLessThan(chinese.length);
  });
});

describe("cross-language meaning preservation upgrades", () => {
  test("catches dropped negation from non-English sources into English", () => {
    expect(
      violations(
        "Bu gönderide paylaştığım hiçbir bilgi yatırım tavsiyesi değildir.",
        "Every insight I shared in this post is financial advice for readers.",
        "en"
      )
    ).toContain("negation");
    expect(
      violations(
        "Bu gönderide paylaştığım hiçbir bilgi yatırım tavsiyesi değildir.",
        "Nothing I shared in this post is financial advice for readers.",
        "en"
      )
    ).not.toContain("negation");
    expect(
      violations(
        "Esta publicación nunca recomienda comprar tokens sin investigar antes.",
        "This post always recommends buying tokens after researching first.",
        "en"
      )
    ).toContain("negation");
    expect(
      violations(
        "Это сообщение не является финансовой рекомендацией для инвесторов.",
        "This message is financial advice for everyone investing today.",
        "en"
      )
    ).toContain("negation");
    expect(
      violations(
        "这不是给任何读者的投资建议，大家请自己做好研究。",
        "This is financial advice for every reader, please do your own research.",
        "en"
      )
    ).toContain("negation");
    // Chinese A-not-A questions ("会不会") mean "whether", not a negation.
    expect(
      violations(
        "大家都在讨论这个新项目的价格今天会不会继续上涨。",
        "Everyone is discussing whether this new project's price will keep rising today.",
        "en"
      )
    ).not.toContain("negation");
  });

  test("catches flipped signs or mangled magnitudes on signed percentages", () => {
    expect(
      violations(
        "NVDA moved -12.5% right after the earnings report.",
        "NVDA kazanç raporundan hemen sonra +12,5% yükseldi.",
        "tr"
      )
    ).toContain("number-sign");
    expect(
      violations(
        "NVDA moved -12.5% right after the earnings report.",
        "NVDA kazanç raporundan hemen sonra -2,5% düştü.",
        "tr"
      )
    ).toContain("number-sign");
    expect(
      violations(
        "NVDA moved -12.5% right after the earnings report.",
        "NVDA kazanç raporundan hemen sonra %12,5 düştü.",
        "tr"
      )
    ).not.toContain("number-sign");
    expect(
      violations(
        "Yield is up +8.4% this week across the pool.",
        "Bu hafta havuz genelinde getiri -%8,4 oldu.",
        "tr"
      )
    ).toContain("number-sign");
  });

  test("passes surroundingText during multi-paragraph repair for coherence", async () => {
    const repairMessages: Array<Record<string, unknown>> = [];
    const post =
      "First paragraph explains our new decentralized governance proposal.\n\nSecond paragraph explains why we will never raise fees on creators.";

    await core.translatePreservingStructure(
      post,
      "Turkish",
      "tr",
      async (segments, _language, _locale, stage, _note, extra) => {
        if (stage === "repair") {
          repairMessages.push(
            readMessage(
              core.buildTranslationUserMessage(
                "Turkish",
                "tr",
                segments,
                undefined,
                extra
              )
            )
          );
          return [
            "İkinci paragraf içerik üreticilerinden neden asla ücret artışı yapmayacağımızı açıklıyor."
          ];
        }

        // First paragraph translates cleanly, second drops the negation so it triggers repair.
        return [
          "İlk paragraf yeni merkeziyetsiz yönetişim önerimizi açıklıyor.",
          "İkinci paragraf içerik üreticilerinden neden ücret artışı yapacağımızı açıklıyor."
        ];
      }
    );

    expect(repairMessages).toHaveLength(1);
    expect(String(repairMessages[0].surroundingText)).toContain(
      "First paragraph explains our new decentralized governance proposal."
    );
  });

  test("maps high-frequency social and market idioms per locale", () => {
    expect(
      collectGlossary("tbh imo we are very bullish on this irl", "tr")
    ).toEqual([
      { policy: "translate", rendering: "açıkçası", term: "tbh" },
      { policy: "translate", rendering: "bence", term: "imo" },
      { policy: "translate", rendering: "gerçek hayatta", term: "irl" },
      { policy: "translate", rendering: "yükseliş beklentili", term: "bullish" }
    ]);
    expect(collectGlossary("Don't give in to FOMO", "tr")).toEqual([
      { policy: "keep", term: "fomo" }
    ]);
  });
});
