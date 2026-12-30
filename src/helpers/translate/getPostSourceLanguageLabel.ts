import { detectPostContentLanguage } from "@/helpers/translate/detectPostContentLanguage";
import type { TranslationKey } from "@/i18n/createTranslator";
import { getSourceLanguageForm } from "@/i18n/sourceLanguageForms";
import type { Locale } from "@/i18n/types";

const LOCALE_LANGUAGE_LABEL_KEYS: Record<Locale, TranslationKey> = {
  de: "language.german",
  en: "language.english",
  es: "language.spanish",
  fr: "language.french",
  id: "language.indonesian",
  ja: "language.japanese",
  ms: "language.malay",
  ru: "language.russian",
  ta: "language.tamil",
  tr: "language.turkish",
  uk: "language.ukrainian",
  vi: "language.vietnamese",
  zh: "language.chinese"
};

type Translator = (key: TranslationKey) => string;

const displayNamesCache = new Map<string, Intl.DisplayNames | null>();

/**
 * Names a source language that has no curated key.
 *
 * The server may name any BCP-47 language ("ko", "pt-BR", "zh-Hans"), because a
 * post is not limited to the 13 UI locales. `Intl` carries the name in the
 * reader's language, so a Korean post reads "Korece" rather than "unknown".
 */
const getIntlLanguageLabel = (
  code: string,
  displayLocale: Locale
): string | null => {
  if (typeof Intl === "undefined" || typeof Intl.DisplayNames === "undefined") {
    return null;
  }

  const cacheKey = `${displayLocale}:${code}`;

  if (!displayNamesCache.has(cacheKey)) {
    try {
      displayNamesCache.set(
        cacheKey,
        new Intl.DisplayNames([displayLocale], { type: "language" })
      );
    } catch {
      displayNamesCache.set(cacheKey, null);
    }
  }

  const displayNames = displayNamesCache.get(cacheKey) ?? null;

  if (!displayNames) {
    return null;
  }

  const primary = code.split("-")[0].toLowerCase();

  try {
    const label = displayNames.of(primary);

    if (!label || label.toLowerCase() === primary) {
      return null;
    }

    return label;
  } catch {
    return null;
  }
};

const isCuratedLocale = (code: string): code is Locale =>
  Object.hasOwn(LOCALE_LANGUAGE_LABEL_KEYS, code);

export const getLanguageLabel = (
  code: string,
  t: Translator,
  displayLocale: Locale
): string | null => {
  const normalized = code.trim().toLowerCase();

  if (!normalized) {
    return null;
  }

  if (isCuratedLocale(normalized)) {
    return t(LOCALE_LANGUAGE_LABEL_KEYS[normalized]);
  }

  return getIntlLanguageLabel(normalized, displayLocale);
};

export const getPostSourceLanguageLabel = (
  content: string,
  t: Translator,
  displayLocale: Locale = "en"
): string => {
  const detectedLocale = detectPostContentLanguage(content);

  if (!detectedLocale) {
    return t("post.translate.unknownSourceLanguage");
  }

  return (
    getSourceLanguageForm(detectedLocale, displayLocale) ??
    t(LOCALE_LANGUAGE_LABEL_KEYS[detectedLocale])
  );
};

export const getPostSourceLanguageLabelFromLocale = (
  sourceLocale: string | null | undefined,
  content: string,
  t: Translator,
  displayLocale: Locale = "en"
): string => {
  if (sourceLocale) {
    const sourceForm = getSourceLanguageForm(sourceLocale, displayLocale);

    if (sourceForm) {
      return sourceForm;
    }

    const label = getLanguageLabel(sourceLocale, t, displayLocale);

    // A stale row can carry a language the text never was; detection at least
    // keeps the label plausible instead of printing a code.
    return label ?? getPostSourceLanguageLabel(content, t, displayLocale);
  }

  return getPostSourceLanguageLabel(content, t, displayLocale);
};
