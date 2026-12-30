import {
  getSuggestedGroupSlug,
  type SuggestedGroupCopy,
  type SuggestedGroupLocaleCopy
} from "@/data/suggestedGroupCatalog";
import enCopy from "@/i18n/suggestedGroups/en";
import type { Locale } from "@/i18n/types";

/**
 * English is the fallback and ships with the code. Every other locale loads
 * with its message catalog (localeRegistry): all 13 were 18 KB gzip on the
 * first feed paint, and a reader needs one.
 */
export const SUGGESTED_GROUP_COPY_BY_LOCALE: {
  en: SuggestedGroupLocaleCopy;
} & Partial<Record<Locale, SuggestedGroupLocaleCopy>> = { en: enCopy };

const copyLoaders: Record<
  Exclude<Locale, "en">,
  () => Promise<{ default: SuggestedGroupLocaleCopy }>
> = {
  de: () => import("@/i18n/suggestedGroups/de"),
  es: () => import("@/i18n/suggestedGroups/es"),
  fr: () => import("@/i18n/suggestedGroups/fr"),
  id: () => import("@/i18n/suggestedGroups/id"),
  ja: () => import("@/i18n/suggestedGroups/ja"),
  ms: () => import("@/i18n/suggestedGroups/ms"),
  ru: () => import("@/i18n/suggestedGroups/ru"),
  ta: () => import("@/i18n/suggestedGroups/ta"),
  tr: () => import("@/i18n/suggestedGroups/tr"),
  uk: () => import("@/i18n/suggestedGroups/uk"),
  vi: () => import("@/i18n/suggestedGroups/vi"),
  zh: () => import("@/i18n/suggestedGroups/zh")
};

export const loadSuggestedGroupCopy = async (locale: Locale): Promise<void> => {
  if (locale === "en" || SUGGESTED_GROUP_COPY_BY_LOCALE[locale]) {
    return;
  }

  try {
    SUGGESTED_GROUP_COPY_BY_LOCALE[locale] = (
      await copyLoaders[locale]()
    ).default;
  } catch {
    // Group names fall back to English.
  }
};

export const resolveSuggestedGroupCopy = (
  address: string,
  locale: Locale
): SuggestedGroupCopy | null => {
  const slug = getSuggestedGroupSlug(address);

  if (!slug) {
    return null;
  }

  return (
    SUGGESTED_GROUP_COPY_BY_LOCALE[locale]?.[slug] ??
    SUGGESTED_GROUP_COPY_BY_LOCALE.en[slug]
  );
};
