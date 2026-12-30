import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import type { Locale } from "@/i18n/types";

export interface TimelineSection {
  /** Stable for as long as the reader's day lasts. */
  key: string;
  label: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (date: Date): number =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** Days since Monday. */
const weekdayFromMonday = (date: Date): number => (date.getDay() + 6) % 7;

const capitalize = (text: string, tag: string): string =>
  text.charAt(0).toLocaleUpperCase(tag) + text.slice(1);

/**
 * Where a moment stands in a list that runs back in time: today, yesterday,
 * earlier this week, earlier this month, then month by month.
 *
 * The browser knows these names in every language, so there is nothing here to
 * translate.
 */
export const timelineSection = (
  moment: Date | number | string,
  locale: Locale,
  now = Date.now()
): TimelineSection | null => {
  const date = new Date(moment);

  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  const tag = resolveLocaleTag(locale);
  const today = new Date(now);
  // Rounded: a day is 23 or 25 hours long twice a year.
  const daysAgo = Math.max(
    0,
    Math.round((startOfDay(today) - startOfDay(date)) / DAY_MS)
  );
  const relative = (value: number, unit: "day" | "month" | "week"): string =>
    capitalize(
      new Intl.RelativeTimeFormat(tag, { numeric: "auto" }).format(value, unit),
      tag
    );

  if (daysAgo <= 1) {
    return {
      key: daysAgo === 0 ? "today" : "yesterday",
      label: relative(-daysAgo, "day")
    };
  }

  if (daysAgo <= weekdayFromMonday(today)) {
    return { key: "week", label: relative(0, "week") };
  }

  const isThisYear = date.getFullYear() === today.getFullYear();

  if (isThisYear && date.getMonth() === today.getMonth()) {
    return { key: "month", label: relative(0, "month") };
  }

  return {
    key: `${date.getFullYear()}-${date.getMonth() + 1}`,
    label: capitalize(
      new Intl.DateTimeFormat(tag, {
        month: "long",
        ...(isThisYear ? {} : { year: "numeric" })
      }).format(date),
      tag
    )
  };
};

/** Cuts a list, newest first, into its sections. */
export const groupByTimeline = <T>(
  items: readonly T[],
  momentOf: (item: T) => number | string | null,
  locale: Locale,
  now = Date.now()
): { items: T[]; section: TimelineSection | null }[] => {
  const groups: { items: T[]; section: TimelineSection | null }[] = [];

  for (const item of items) {
    const moment = momentOf(item);
    const section =
      moment === null ? null : timelineSection(moment, locale, now);
    const last = groups.at(-1);

    // Without a date it belongs to what stands around it.
    if (last && (!section || last.section?.key === section.key)) {
      last.items.push(item);
    } else {
      groups.push({ items: [item], section });
    }
  }

  return groups;
};
