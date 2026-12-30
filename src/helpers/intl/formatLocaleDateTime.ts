import type { DateTimeFormatKey } from "@/helpers/datetime/formatLocalizedDateTime";
import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import type { Locale } from "@/i18n/types";

/**
 * `Intl.DateTimeFormat` construction costs more than the format call itself, and
 * every feed row formats a timestamp on render, so formatters are built once per
 * locale + option set and reused.
 */
const dateFormatterCache = new Map<string, Intl.DateTimeFormat>();

const getDateFormatter = (
  key: string,
  tag: string,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat => {
  const cacheKey = `${tag}:${key}`;
  const cached = dateFormatterCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.DateTimeFormat(tag, options);
  dateFormatterCache.set(cacheKey, formatter);

  return formatter;
};

const formatAccountJoined = (date: Date, tag: string): string =>
  getDateFormatter("accountJoined", tag, {
    month: "short",
    year: "numeric"
  }).format(date);

const formatCollectEnd = (date: Date, tag: string): string =>
  getDateFormatter("collectEnd", tag, {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);

const formatFullPost = (date: Date, tag: string): string => {
  const time = getDateFormatter("clock", tag, {
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
  const day = getDateFormatter("day", tag, {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);

  return `${time} · ${day}`;
};

const formatPostTimestampTooltip = (date: Date, tag: string): string => {
  const time = getDateFormatter("clock", tag, {
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
  const day = getDateFormatter("day", tag, {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);

  return `${time} · ${day}`;
};

const formatPremiumExpiry = (date: Date, tag: string): string =>
  getDateFormatter("day", tag, {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);

const formatSession = (date: Date, tag: string): string => {
  const day = getDateFormatter("day", tag, {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
  const time = getDateFormatter("sessionClock", tag, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit"
  }).format(date);

  return `${day} - ${time}`;
};

const FORMATTERS: Record<
  DateTimeFormatKey,
  (date: Date, tag: string) => string
> = {
  accountJoined: formatAccountJoined,
  collectEnd: formatCollectEnd,
  fullPost: formatFullPost,
  postTimestampTooltip: formatPostTimestampTooltip,
  premiumExpiry: formatPremiumExpiry,
  session: formatSession
};

export const formatLocaleDateTime = (
  date: Date | string,
  formatKey: DateTimeFormatKey,
  locale: Locale
): string => {
  const parsed = new Date(date);

  if (!Number.isFinite(parsed.valueOf())) {
    return "";
  }

  const tag = resolveLocaleTag(locale);
  return FORMATTERS[formatKey](parsed, tag);
};

export const formatLocaleDayKey = (date: Date): string =>
  getDateFormatter("dayKey", "en-CA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(date);

export const formatLocaleNotificationDayLabel = (
  dayKey: string,
  locale: Locale
): string => {
  const parsed = new Date(`${dayKey}T12:00:00`);

  if (!Number.isFinite(parsed.valueOf())) {
    return dayKey;
  }

  return getDateFormatter("notificationDay", resolveLocaleTag(locale), {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(parsed);
};
