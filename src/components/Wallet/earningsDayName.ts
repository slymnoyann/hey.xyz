import { timelineSection } from "@/helpers/datetime/timelineSection";
import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import type { Locale } from "@/i18n/types";

/**
 * "Today", "Yesterday", and before that the weekday: in full with its date, or
 * alone where the date stands beside it.
 */
export const earningsDayName = (
  start: number,
  locale: Locale,
  { isShort = false }: { isShort?: boolean } = {}
): string => {
  const section = timelineSection(start, locale);

  if (section?.key === "today" || section?.key === "yesterday") {
    return section.label;
  }

  const tag = resolveLocaleTag(locale);
  const isThisYear = new Date(start).getFullYear() === new Date().getFullYear();
  const name = new Intl.DateTimeFormat(tag, {
    weekday: "long",
    ...(isShort ? {} : { day: "numeric", month: "long" }),
    ...(isThisYear ? {} : { year: "numeric" })
  }).format(start);

  return name.charAt(0).toLocaleUpperCase(tag) + name.slice(1);
};
