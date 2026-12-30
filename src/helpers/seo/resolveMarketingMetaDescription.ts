import {
  getMarketingPageMetaDescription,
  getPremiumMetaDescription,
  type MarketingPageMetaKey
} from "@/i18n/locales/pages/metaDescriptions";
import type { Locale } from "@/i18n/types";

export const resolveMarketingPageDescription = (
  locale: Locale,
  key: MarketingPageMetaKey,
  contentMetaDescription?: string
): string =>
  contentMetaDescription?.trim() ||
  getMarketingPageMetaDescription(key, locale);

export const resolvePremiumPageDescription = (locale: Locale): string =>
  getPremiumMetaDescription(locale);
