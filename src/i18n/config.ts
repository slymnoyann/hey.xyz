import type { LocaleDefinition } from "@/i18n/types";

export const DEFAULT_LOCALE = "en" as const;

const endonymCollator = new Intl.Collator("en", { sensitivity: "base" });

/**
 * Every language is listed in its own script and sorted by that name, so a
 * reader who lands on a language they cannot read can still find their own.
 */
const LOCALE_DEFINITIONS: LocaleDefinition[] = [
  { id: "de", labelKey: "language.german", nativeName: "Deutsch" },
  { id: "en", labelKey: "language.english", nativeName: "English" },
  { id: "es", labelKey: "language.spanish", nativeName: "Español" },
  { id: "fr", labelKey: "language.french", nativeName: "Français" },
  { id: "id", labelKey: "language.indonesian", nativeName: "Bahasa Indonesia" },
  { id: "ja", labelKey: "language.japanese", nativeName: "日本語" },
  { id: "ms", labelKey: "language.malay", nativeName: "Bahasa Melayu" },
  { id: "ru", labelKey: "language.russian", nativeName: "Русский" },
  { id: "ta", labelKey: "language.tamil", nativeName: "தமிழ்" },
  { id: "tr", labelKey: "language.turkish", nativeName: "Türkçe" },
  { id: "uk", labelKey: "language.ukrainian", nativeName: "Українська" },
  { id: "vi", labelKey: "language.vietnamese", nativeName: "Tiếng Việt" },
  { id: "zh", labelKey: "language.chinese", nativeName: "中文" }
];

export const SUPPORTED_LOCALES: LocaleDefinition[] =
  LOCALE_DEFINITIONS.toSorted((first, second) =>
    endonymCollator.compare(first.nativeName, second.nativeName)
  );
