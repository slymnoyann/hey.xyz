import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import type { StockRange } from "@/helpers/tokenizedStocks";
import type { Locale } from "@/i18n/types";

const formatterCache = new Map<string, Intl.DateTimeFormat>();

const getFormatter = (
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
  useUtc: boolean
): Intl.DateTimeFormat => {
  const tag = resolveLocaleTag(locale);
  const cacheKey = `${tag}:${useUtc ? "utc" : "local"}:${JSON.stringify(options)}`;
  const cached = formatterCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.DateTimeFormat(tag, {
    ...options,
    ...(useUtc ? { timeZone: "UTC" } : {})
  });
  formatterCache.set(cacheKey, formatter);
  return formatter;
};

/**
 * Chart axis tick. Multi-day ranges bucket by calendar day, so those labels are
 * formatted in UTC to keep a bucket stable regardless of the reader's zone. A
 * 1D range spans hours rather than days, where day/month labels would render the
 * same text for every tick and the axis would read as frozen, so it formats
 * clock times in the reader's own zone and lines up with the "last updated"
 * timestamp shown above the chart.
 */
export const formatStockAxisLabel = (
  timestampMs: number,
  locale: Locale,
  range: StockRange
): string => {
  const date = new Date(timestampMs);

  if (!Number.isFinite(date.valueOf())) {
    return "";
  }

  const isIntraday = range === "1D";
  const isMultiYear = range === "5Y" || range === "MAX";

  return getFormatter(
    locale,
    isIntraday
      ? { hour: "2-digit", minute: "2-digit" }
      : isMultiYear
        ? { month: "short", year: "numeric" }
        : { day: "numeric", month: "short" },
    !isIntraday
  ).format(date);
};

/** Feed timestamp for "last updated", in the reader's own time zone. */
export const formatStockUpdatedAt = (
  timestampMs: number,
  locale: Locale
): string => {
  const date = new Date(timestampMs);

  if (!Number.isFinite(date.valueOf())) {
    return "";
  }

  const day = getFormatter(
    locale,
    { day: "numeric", month: "short" },
    false
  ).format(date);
  const time = getFormatter(
    locale,
    { hour: "numeric", minute: "2-digit" },
    false
  ).format(date);

  return `${day}, ${time}`;
};

/**
 * Tooltip label for a plotted point. An intraday range is read by clock time
 * (the same shape as "last updated"), while multi-day ranges read by date, with
 * the year included because those ranges can cross into a previous one.
 */
export const formatStockPointTime = (
  timestampMs: number,
  locale: Locale,
  range: StockRange
): string => {
  const date = new Date(timestampMs);

  if (!Number.isFinite(date.valueOf())) {
    return "";
  }

  if (range === "1D" || range === "5D") {
    return formatStockUpdatedAt(timestampMs, locale);
  }

  return getFormatter(
    locale,
    { day: "numeric", month: "short", year: "numeric" },
    true
  ).format(date);
};

export const formatStockTimestampMs = (iso: string | null): number | null => {
  if (!iso) {
    return null;
  }

  const parsed = Date.parse(iso);

  return Number.isFinite(parsed) ? parsed : null;
};

/**
 * A calendar day for dividend and split rows. Date-only values (`2026-11-12`)
 * are days in the market's own calendar, so they format in UTC; otherwise a
 * reader west of UTC would see the day before.
 */
export const formatStockCalendarDate = (
  value: string,
  locale: Locale
): string => {
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value
  );

  if (!Number.isFinite(date.valueOf())) {
    return "";
  }

  return getFormatter(
    locale,
    { day: "numeric", month: "short", year: "numeric" },
    true
  ).format(date);
};

/** "Monday 04:00" in the reader's own zone: when a frozen price moves again. */
export const formatStockPriceStart = (date: Date, locale: Locale): string =>
  getFormatter(
    locale,
    { hour: "2-digit", minute: "2-digit", weekday: "long" },
    false
  ).format(date);
