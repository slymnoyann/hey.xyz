import { describe, expect, test } from "vitest";
import {
  detectPostContentLanguage,
  shouldTranslatePostContent
} from "@/helpers/translate/detectPostContentLanguage";
import type { Locale } from "@/i18n/types";
import {
  detectConfidentSourceLocale,
  getTranslationGateVerdict
} from "../../../server/translationGate.mjs";

/**
 * One realistic short post per UI language — the shape a feed actually carries
 * (a release note, a greeting, a question) rather than a paragraph, because a
 * detector that only works on long text never runs in production.
 */
const POSTS: Record<Locale, string> = {
  de: "Wir haben gerade das neue Update veröffentlicht. Schaut es euch an!",
  en: "We just shipped the new update, check it out!",
  es: "Acabamos de lanzar la nueva actualización. ¡Échale un vistazo!",
  fr: "Nous venons de publier la nouvelle mise à jour. Allez voir !",
  id: "Kami baru saja merilis pembaruan terbaru untuk semua pengguna.",
  ja: "新しいアップデートを公開しました。ぜひチェックしてみてください！",
  ms: "Kami baru sahaja melancarkan kemas kini terbaharu untuk semua pengguna.",
  ru: "Мы только что выпустили новое обновление. Посмотрите, пожалуйста!",
  ta: "புதிய புதுப்பிப்பை வெளியிட்டுள்ளோம். தயவுசெய்து பாருங்கள்!",
  tr: "Yeni güncellemeyi az önce yayınladık. Lütfen bir göz atın!",
  uk: "Ми щойно випустили нове оновлення. Будь ласка, погляньте!",
  vi: "Chúng tôi vừa phát hành bản cập nhật mới. Hãy xem thử nhé!",
  zh: "我们刚刚发布了新的更新，快来看看！"
};

const LOCALES = Object.keys(POSTS) as Locale[];

/**
 * Malay and Indonesian share their function words, so the product decided the
 * two are never separated by vocabulary alone (`detectPostContentLanguage`).
 * A post in one of them is therefore still requested when the reader asked for
 * the other — the model returns it unchanged and the handler marks it a no-op.
 */
const UNDECIDABLE_PAIR: readonly Locale[] = ["id", "ms"];

describe("auto translation across every UI language", () => {
  test("covers every supported locale", () => {
    expect(LOCALES).toHaveLength(13);
  });

  test("requests foreign prose for every target language", () => {
    const failures: string[] = [];

    for (const target of LOCALES) {
      for (const source of LOCALES) {
        if (source === target) {
          continue;
        }

        if (!shouldTranslatePostContent(POSTS[source], target)) {
          failures.push(`client skipped ${source}->${target}`);
        }

        const verdict = getTranslationGateVerdict(POSTS[source], target);

        if (verdict) {
          failures.push(`server ${verdict.reason} ${source}->${target}`);
        }
      }
    }

    expect(failures).toEqual([]);
  });

  test("leaves a post already in the reader's language alone", () => {
    const failures: string[] = [];

    for (const target of LOCALES) {
      if (UNDECIDABLE_PAIR.includes(target)) {
        continue;
      }

      if (shouldTranslatePostContent(POSTS[target], target)) {
        failures.push(`client requested ${target}->${target}`);
      }

      const verdict = getTranslationGateVerdict(POSTS[target], target);

      if (verdict?.reason !== "same-language") {
        failures.push(`server ${verdict?.reason ?? "null"} ${target}`);
      }
    }

    expect(failures).toEqual([]);
  });

  test("keeps the Malay and Indonesian pair undecided instead of guessing", () => {
    for (const target of UNDECIDABLE_PAIR) {
      expect(shouldTranslatePostContent(POSTS[target], target)).toBe(true);
      expect(getTranslationGateVerdict(POSTS[target], target)).toBeNull();
    }
  });

  test("recognises one-line posts the feed is full of", () => {
    const oneLiners: [Locale, string][] = [
      ["de", "Das ist wirklich stark heute"],
      ["es", "Esto está muy bien, gracias"],
      ["fr", "C'est vraiment bien, merci"],
      ["tr", "Bu gerçekten çok iyi, teşekkürler"],
      ["uk", "Це дуже добре, дякую"],
      ["vi", "Cái này rất tốt, cảm ơn"],
      ["ru", "Это очень хорошо, спасибо"],
      ["ja", "これは本当にいいですね"],
      ["zh", "这个真的很好"],
      ["ta", "இது மிகவும் நல்லது"]
    ];

    const failures = oneLiners.filter(
      ([locale, content]) =>
        detectPostContentLanguage(content) !== locale ||
        shouldTranslatePostContent(content, locale)
    );

    expect(failures).toEqual([]);
  });

  test("recognises English one-liners so an English reader gets no request", () => {
    const englishSamples = [
      "sounds like a W to me",
      "this is huge",
      "we are so back",
      "Builder and investor writing about markets.",
      "yep"
    ];

    expect(
      englishSamples.filter((sample) =>
        shouldTranslatePostContent(sample, "en")
      )
    ).toEqual([]);
  });

  test("never lets the server name a language the client would not", () => {
    const disagreements = LOCALES.flatMap((locale) => {
      const server = detectConfidentSourceLocale(POSTS[locale]);
      const client = detectPostContentLanguage(POSTS[locale]);

      return server !== null && server !== client
        ? [`${locale}: server ${server}, client ${client}`]
        : [];
    });

    expect(disagreements).toEqual([]);
  });
});
