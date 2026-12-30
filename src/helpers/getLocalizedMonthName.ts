import type { Locale } from "@/i18n/types";

export const getLocalizedMonthName = (
  locale: Locale,
  date: Date = new Date(),
  month: "long" | "short" = "long"
): string => {
  try {
    return new Intl.DateTimeFormat(locale, { month, timeZone: "UTC" }).format(
      date
    );
  } catch {
    return new Intl.DateTimeFormat("en", { month, timeZone: "UTC" }).format(
      date
    );
  }
};
