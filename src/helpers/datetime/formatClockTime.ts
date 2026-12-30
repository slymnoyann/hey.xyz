import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import type { Locale } from "@/i18n/types";

const formatterCache = new Map<string, Intl.DateTimeFormat>();

const getClockFormatter = (locale: Locale): Intl.DateTimeFormat => {
  const tag = resolveLocaleTag(locale);
  const cached = formatterCache.get(tag);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.DateTimeFormat(tag, {
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit"
  });
  formatterCache.set(tag, formatter);

  return formatter;
};

/**
 * Wall-clock time in the reader's own zone, so a UTC reset reads as "03:00"
 * for someone in Istanbul instead of asking them to convert it.
 */
export const formatClockTime = (
  iso: string | null,
  locale: Locale
): string | null => {
  if (!iso) {
    return null;
  }

  const parsed = new Date(iso);

  if (!Number.isFinite(parsed.valueOf())) {
    return null;
  }

  return getClockFormatter(locale).format(parsed);
};
