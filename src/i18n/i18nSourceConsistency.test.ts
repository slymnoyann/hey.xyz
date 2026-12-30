import { describe, expect, it } from "vitest";
import { SUPPORTED_LOCALES } from "@/i18n/config";
import { formatTranslation } from "@/i18n/formatTranslation";
import de from "@/i18n/locales/de";
import en from "@/i18n/locales/en";
import es from "@/i18n/locales/es";
import fr from "@/i18n/locales/fr";
import id from "@/i18n/locales/id";
import ja from "@/i18n/locales/ja";
import ms from "@/i18n/locales/ms";
import ru from "@/i18n/locales/ru";
import ta from "@/i18n/locales/ta";
import tr from "@/i18n/locales/tr";
import uk from "@/i18n/locales/uk";
import vi from "@/i18n/locales/vi";
import zh from "@/i18n/locales/zh";
import { mergeLocaleOverrides } from "@/i18n/mergeLocaleOverrides";
import deOverrides from "@/i18n/overrides/de.json";
import esOverrides from "@/i18n/overrides/es.json";
import frOverrides from "@/i18n/overrides/fr.json";
import idOverrides from "@/i18n/overrides/id.json";
import jaOverrides from "@/i18n/overrides/ja.json";
import msOverrides from "@/i18n/overrides/ms.json";
import ruOverrides from "@/i18n/overrides/ru.json";
import taOverrides from "@/i18n/overrides/ta.json";
import ukOverrides from "@/i18n/overrides/uk.json";
import viOverrides from "@/i18n/overrides/vi.json";
import zhOverrides from "@/i18n/overrides/zh.json";
import { getSourceLanguageForm } from "@/i18n/sourceLanguageForms";
import type { Locale } from "@/i18n/types";

const BASE_MESSAGES = {
  de,
  en,
  es,
  fr,
  id,
  ja,
  ms,
  ru,
  ta,
  tr,
  uk,
  vi,
  zh
} as const;

const OVERRIDES: Partial<Record<Locale, Record<string, unknown>>> = {
  de: deOverrides,
  es: esOverrides,
  fr: frOverrides,
  id: idOverrides,
  ja: jaOverrides,
  ms: msOverrides,
  ru: ruOverrides,
  ta: taOverrides,
  uk: ukOverrides,
  vi: viOverrides,
  zh: zhOverrides
};

// What a reader actually sees: the locale file with its overrides layered on.
const MESSAGES = Object.fromEntries(
  (Object.keys(BASE_MESSAGES) as Locale[]).map((locale) => [
    locale,
    mergeLocaleOverrides(
      BASE_MESSAGES[locale] as Record<string, unknown>,
      OVERRIDES[locale] ?? {}
    )
  ])
) as Record<Locale, typeof en>;

const LOCALES = Object.keys(MESSAGES) as Locale[];

// A hard-coded month is only a bug once a later copy of the string ships; the
// card must always read the month from Intl so it cannot go stale again.
const STALE_MONTH_TOKENS = [
  "oktober",
  "oktobar",
  "octubre",
  "octobre",
  "октябрь",
  "октября",
  "жовтень",
  "жовтня",
  "அக்டோபர்",
  "10月",
  "10 月",
  "november",
  "ноябрь",
  "ноября",
  "листопад",
  "листопада",
  "நவம்பர்",
  "11月",
  "11 月"
];

describe("user rewards card", () => {
  it("interpolates the month instead of hard-coding one", () => {
    for (const locale of LOCALES) {
      const description = MESSAGES[locale].sidebar.userRewards.description;

      expect(description, locale).toContain("{month}");
    }
  });

  it("carries no baked-in month name that can go stale", () => {
    for (const locale of LOCALES) {
      const description =
        MESSAGES[locale].sidebar.userRewards.description.toLowerCase();

      for (const token of STALE_MONTH_TOKENS) {
        expect(description, `${locale} / ${token}`).not.toContain(token);
      }
    }
  });

  it("renders whatever month the formatter reports", () => {
    const november = new Date("2026-11-15T12:00:00Z");

    for (const locale of LOCALES) {
      const month = new Intl.DateTimeFormat(locale, {
        month: "long"
      }).format(november);
      const rendered = formatTranslation(
        MESSAGES[locale].sidebar.userRewards.description,
        { month }
      );

      expect(rendered, locale).toContain(month);
      expect(rendered, locale).not.toContain("{month}");
    }
  });
});

describe("footer brand line", () => {
  it("keeps the Lens reference in every locale", () => {
    for (const locale of LOCALES) {
      const label = MESSAGES[locale].footer.hey;

      expect(label.trim(), locale).not.toBe("");
      expect(label, locale).not.toBe("Hey");
      expect(label.toLowerCase(), locale).toContain("lens");
    }
  });
});

describe("translatedFrom copy", () => {
  const needsObliqueForm: Locale[] = [
    "es",
    "fr",
    "id",
    "ms",
    "ru",
    "ta",
    "tr",
    "uk",
    "vi"
  ];

  it("has an oblique source name for every locale pair it renders", () => {
    for (const displayLocale of needsObliqueForm) {
      for (const sourceLocale of LOCALES) {
        expect(
          getSourceLanguageForm(sourceLocale, displayLocale),
          `${displayLocale} <- ${sourceLocale}`
        ).toBeTruthy();
      }
    }
  });

  it("reads naturally once the oblique name is substituted", () => {
    const cases: Array<[Locale, Locale, string]> = [
      ["tr", "en", "İngilizceden çevrildi"],
      ["ru", "en", "Переведено с английского"],
      ["uk", "en", "Перекладено з англійської"],
      ["ta", "en", "ஆங்கிலத்திலிருந்து மொழிபெயர்க்கப்பட்டது"],
      ["tr", "ja", "Japoncadan çevrildi"],
      ["ru", "ja", "Переведено с японского"],
      ["uk", "ja", "Перекладено з японської"],
      ["ta", "ja", "ஜப்பானியத்திலிருந்து மொழிபெயர்க்கப்பட்டது"],
      ["es", "en", "Traducido del inglés"],
      ["es", "ja", "Traducido del japonés"],
      ["fr", "en", "Traduit depuis l'anglais"],
      ["fr", "ja", "Traduit depuis le japonais"],
      ["id", "en", "Diterjemahkan dari bahasa Inggris"],
      ["ms", "en", "Diterjemahkan daripada bahasa Inggeris"],
      ["vi", "en", "Được dịch từ tiếng Anh"]
    ];

    for (const [displayLocale, sourceLocale, expected] of cases) {
      const template = MESSAGES[displayLocale].post.translate.translatedFrom;
      const rendered = formatTranslation(template, {
        language: getSourceLanguageForm(sourceLocale, displayLocale) ?? ""
      });

      expect(rendered, `${displayLocale} <- ${sourceLocale}`).toBe(expected);
    }
  });

  it("does not double up the case marker in the template", () => {
    expect(MESSAGES.tr.post.translate.translatedFrom).not.toContain("dilinden");
    expect(MESSAGES.ru.post.translate.translatedFrom).not.toContain(
      "с {language}"
    );
    expect(MESSAGES.uk.post.translate.translatedFrom).not.toContain(
      "з {language}"
    );
    expect(MESSAGES.ta.post.translate.translatedFrom).not.toContain(
      "மொழியிலிருந்து"
    );
  });

  it("keeps nominative interpolation for the remaining locales", () => {
    expect(en.post.translate.translatedFrom).toBe("Translated from {language}");
    expect(de.post.translate.translatedFrom).toBe("Aus {language} übersetzt");
  });
});

describe("feed copy", () => {
  const readMessage = (locale: Locale, key: string): string => {
    let current: unknown = MESSAGES[locale];

    for (const segment of key.split(".")) {
      if (!current || typeof current !== "object") {
        return "";
      }

      current = (current as Record<string, unknown>)[segment];
    }

    return typeof current === "string" ? current : "";
  };

  // Strings a reader meets while browsing Following, Discover and All posts.
  const FEED_KEYS = [
    "comment.noMoreReplies",
    "home.composer.keepEditing",
    "home.composer.loadFailed",
    "home.feed.following",
    "home.feed.guestFollowingTitle",
    "home.feed.highlights",
    "home.feed.pinnedAllPosts",
    "home.guestFeed.message",
    "home.guestFeed.title",
    "post.feed.postedInGroup",
    "post.poll.insufficientGas",
    "sidebar.dailyHpClaim.card.claimButton",
    "sidebar.platformStats.posts"
  ];

  it("is translated in every non-English locale", () => {
    const failures: string[] = [];

    for (const locale of LOCALES) {
      if (locale === "en") {
        continue;
      }

      for (const key of FEED_KEYS) {
        if (readMessage(locale, key) === readMessage("en", key)) {
          failures.push(`${locale}:${key}`);
        }
      }
    }

    expect(failures).toEqual([]);
  });

  it("keeps the posted-in group placeholder", () => {
    for (const locale of LOCALES) {
      expect(readMessage(locale, "post.feed.postedInGroup"), locale).toContain(
        "{name}"
      );
    }
  });
});

describe("language switcher", () => {
  it("lists every locale exactly once", () => {
    const ids = SUPPORTED_LOCALES.map((entry) => entry.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(ids)).toEqual(new Set(LOCALES));
  });

  it("names each language in its own script", () => {
    const expected: Record<Locale, string> = {
      de: "Deutsch",
      en: "English",
      es: "Español",
      fr: "Français",
      id: "Bahasa Indonesia",
      ja: "日本語",
      ms: "Bahasa Melayu",
      ru: "Русский",
      ta: "தமிழ்",
      tr: "Türkçe",
      uk: "Українська",
      vi: "Tiếng Việt",
      zh: "中文"
    };

    for (const entry of SUPPORTED_LOCALES) {
      expect(entry.nativeName, entry.id).toBe(expected[entry.id]);
    }
  });

  it("sorts by the endonym so a lost reader can scan for it", () => {
    const names = SUPPORTED_LOCALES.map((entry) => entry.nativeName);
    const sorted = [...names].sort(
      new Intl.Collator("en", { sensitivity: "base" }).compare
    );

    expect(names).toEqual(sorted);
  });
});
