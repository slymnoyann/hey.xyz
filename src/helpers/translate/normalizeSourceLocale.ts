import type { Locale } from "@/i18n/types";

/**
 * A source language is not limited to the 13 UI locales: a Korean or Portuguese
 * post still has a name, and the label renders it through `Intl.DisplayNames`.
 * Anything that is not a BCP-47 tag (a provider inventing "unknown") is dropped
 * so the UI falls back to its own detection.
 */
const BCP47_LOCALE_REGEX = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;

export const normalizeSourceLocale = (
  value: string | null | undefined
): string | null => {
  if (!value?.trim()) {
    return null;
  }

  const code = value.trim().replace(/_/g, "-").toLowerCase();

  return BCP47_LOCALE_REGEX.test(code) ? code : null;
};

/** The curated 13, for code paths that need a `Locale` rather than a label. */
export const toSupportedLocale = (
  value: string | null | undefined
): Locale | null => {
  const code = normalizeSourceLocale(value);

  if (!code) {
    return null;
  }

  return code in SUPPORTED_LOCALES ? (code as Locale) : null;
};

const SUPPORTED_LOCALES: Record<string, true> = {
  de: true,
  en: true,
  es: true,
  fr: true,
  id: true,
  ja: true,
  ms: true,
  ru: true,
  ta: true,
  tr: true,
  uk: true,
  vi: true,
  zh: true
};
