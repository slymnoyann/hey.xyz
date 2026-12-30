import type { Locale } from "@/i18n/types";

export const isLocale = (value: string | null): value is Locale =>
  value === "de" ||
  value === "en" ||
  value === "es" ||
  value === "fr" ||
  value === "id" ||
  value === "ja" ||
  value === "ms" ||
  value === "ru" ||
  value === "ta" ||
  value === "tr" ||
  value === "uk" ||
  value === "vi" ||
  value === "zh";
