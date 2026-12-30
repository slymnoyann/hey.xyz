import { parseUtcDayKey } from "@/helpers/analytics/accountAnalyticsRange";
import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import type { Locale } from "@/i18n/types";

const formatterCache = new Map<string, Intl.DateTimeFormat>();

const getDayFormatter = (
  locale: Locale,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat => {
  const tag = resolveLocaleTag(locale);
  const cacheKey = `${tag}:${JSON.stringify(options)}`;
  const cached = formatterCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.DateTimeFormat(tag, {
    ...options,
    timeZone: "UTC"
  });
  formatterCache.set(cacheKey, formatter);

  return formatter;
};

const resolveDay = (dayKey: string): Date | null => parseUtcDayKey(dayKey);

/** Short axis/label form, e.g. "23 Sep". */
export const formatAnalyticsDayLabel = (
  dayKey: string,
  locale: Locale
): string => {
  const day = resolveDay(dayKey);

  if (!day) {
    return dayKey;
  }

  return getDayFormatter(locale, {
    day: "numeric",
    month: "short"
  }).format(day);
};

/** Long form used for screen-reader output, e.g. "23 September 2026". */
export const formatAnalyticsDayFull = (
  dayKey: string,
  locale: Locale
): string => {
  const day = resolveDay(dayKey);

  if (!day) {
    return dayKey;
  }

  return getDayFormatter(locale, {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(day);
};

/** Weekday name for a Monday-first index: 0 is Monday, 6 is Sunday. */
export const formatAnalyticsWeekday = (index: number, locale: Locale): string =>
  // 1 January 2024 was a Monday.
  getDayFormatter(locale, { weekday: "long" }).format(
    new Date(Date.UTC(2024, 0, 1 + index))
  );
