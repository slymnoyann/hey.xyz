import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import type { Locale } from "@/i18n/types";

type CompactDurationUnit = "hour" | "minute" | "second";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const durationFormatterCache = new Map<string, Intl.NumberFormat>();
const dateFormatterCache = new Map<string, Intl.DateTimeFormat>();

const getDurationFormatter = (
  locale: Locale,
  unit: CompactDurationUnit
): Intl.NumberFormat => {
  const tag = resolveLocaleTag(locale);
  const key = `${tag}:${unit}`;
  const cached = durationFormatterCache.get(key);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.NumberFormat(tag, {
    style: "unit",
    unit,
    unitDisplay: "short"
  });
  durationFormatterCache.set(key, formatter);
  return formatter;
};

const getDateFormatter = (
  locale: Locale,
  includeYear: boolean
): Intl.DateTimeFormat => {
  const tag = resolveLocaleTag(locale);
  const key = `${tag}:${includeYear ? "year" : "date"}`;
  const cached = dateFormatterCache.get(key);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {})
  });
  dateFormatterCache.set(key, formatter);
  return formatter;
};

const formatCompactDuration = (
  value: number,
  unit: CompactDurationUnit,
  locale: Locale
): string => getDurationFormatter(locale, unit).format(value);

const formatCompactDate = (date: Date, locale: Locale, now: number): string => {
  const includeYear = date.getFullYear() !== new Date(now).getFullYear();

  return getDateFormatter(locale, includeYear).format(date);
};

const formatRelativeOrAbsolute = (
  date: Date | string,
  locale: Locale = "en",
  now = Date.now()
) => {
  const target = new Date(date);

  if (!Number.isFinite(target.valueOf())) {
    return "";
  }

  const diffMs = Math.max(0, now - target.getTime());
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);

  if (diffMs > DAY_MS) {
    return formatCompactDate(target, locale, now);
  }

  if (diffHour >= 1) {
    return formatCompactDuration(Math.min(24, diffHour), "hour", locale);
  }

  if (diffMin >= 1) {
    return formatCompactDuration(diffMin, "minute", locale);
  }

  return formatCompactDuration(Math.max(1, diffSec), "second", locale);
};

export default formatRelativeOrAbsolute;
