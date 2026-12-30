import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import type { Locale } from "@/i18n/types";

const formatterCache = new Map<string, Intl.NumberFormat>();

const getFormatter = (
  locale: Locale,
  options: Intl.NumberFormatOptions
): Intl.NumberFormat => {
  const tag = resolveLocaleTag(locale);
  const cacheKey = `${tag}:${JSON.stringify(options)}`;
  const cached = formatterCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.NumberFormat(tag, options);
  formatterCache.set(cacheKey, formatter);
  return formatter;
};

export const formatLocaleNumber = (
  value: number,
  options: Intl.NumberFormatOptions = {},
  locale: Locale = getInitialLocale()
): string => getFormatter(locale, options).format(value);

export const formatLocaleDecimalAmount = (
  value: number,
  locale: Locale = getInitialLocale()
): string => {
  if (value > 0 && value < 0.0001) {
    return "<0.0001";
  }

  return formatLocaleNumber(value, { maximumFractionDigits: 4 }, locale);
};
