export type Locale =
  | "de"
  | "en"
  | "es"
  | "fr"
  | "id"
  | "ja"
  | "ms"
  | "ru"
  | "ta"
  | "tr"
  | "uk"
  | "vi"
  | "zh";

export interface LocaleDefinition {
  id: Locale;
  labelKey:
    | "language.chinese"
    | "language.english"
    | "language.french"
    | "language.german"
    | "language.indonesian"
    | "language.japanese"
    | "language.malay"
    | "language.russian"
    | "language.tamil"
    | "language.spanish"
    | "language.turkish"
    | "language.ukrainian"
    | "language.vietnamese";
  /** The language's own name, shown as the primary label in the switcher. */
  nativeName: string;
}
