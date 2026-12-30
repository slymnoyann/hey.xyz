import { buildCanonicalUrl } from "@/helpers/seo/buildPageMeta";
import type { Locale } from "@/i18n/types";

const HREFLANG_BY_LOCALE: Record<Locale, string> = {
  de: "de",
  en: "en",
  es: "es",
  fr: "fr",
  id: "id",
  ja: "ja",
  ms: "ms",
  ru: "ru",
  ta: "ta",
  tr: "tr",
  uk: "uk",
  vi: "vi",
  zh: "zh"
};

export const OG_LOCALE_BY_LOCALE: Record<Locale, string> = {
  de: "de_DE",
  en: "en_US",
  es: "es_ES",
  fr: "fr_FR",
  id: "id_ID",
  ja: "ja_JP",
  ms: "ms_MY",
  ru: "ru_RU",
  ta: "ta_IN",
  tr: "tr_TR",
  uk: "uk_UA",
  vi: "vi_VN",
  zh: "zh_CN"
};

const SUPPORTED_HREFLANG_LOCALES = Object.keys(HREFLANG_BY_LOCALE) as Locale[];

interface HreflangAlternate {
  href: string;
  hreflang: string;
}

export const buildHreflangAlternates = (
  canonicalPath: string
): HreflangAlternate[] => {
  // Locales are client-side only (no URL path/query variants). Emitting many
  // hreflang tags that all point at the same URL is ignored or harmful in GSC.
  const href = buildCanonicalUrl(canonicalPath);
  return [{ href, hreflang: "x-default" }];
};

export const buildOgLocaleAlternates = (activeLocale: Locale): string[] =>
  SUPPORTED_HREFLANG_LOCALES.filter((locale) => locale !== activeLocale).map(
    (locale) => OG_LOCALE_BY_LOCALE[locale]
  );

const SITE_DEFAULT_LOCALE: Locale = "en";

export const buildHtmlLang = (locale: Locale): string =>
  HREFLANG_BY_LOCALE[locale] ?? HREFLANG_BY_LOCALE[SITE_DEFAULT_LOCALE];
