import type { Locale } from "@/i18n/types";

const LOCALE_BCP47: Record<Locale, string> = {
  de: "de-DE",
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  id: "id-ID",
  ja: "ja-JP",
  ms: "ms-MY",
  ru: "ru-RU",
  ta: "ta-IN",
  tr: "tr-TR",
  uk: "uk-UA",
  vi: "vi-VN",
  zh: "zh-CN"
};

export const resolveLocaleTag = (locale: Locale): string =>
  LOCALE_BCP47[locale];
