import { cyrb53 } from "@/helpers/translate/hashTranslationStorageKey";
import type { Locale } from "@/i18n/types";

export type EnglishMessages = Record<string, unknown>;

export type OverrideSourceHashes = Partial<
  Record<Locale, Record<string, string>>
>;

/** Stable fingerprint of the English string an override was translated from. */
export const hashOverrideSource = (source: string): string =>
  cyrb53(source.trim()).toString(36);

const resolvePath = (messages: EnglishMessages, path: string): unknown => {
  let current: unknown = messages;

  for (const segment of path.split(".")) {
    if (!current || typeof current !== "object") {
      return undefined;
    }

    current = (current as Record<string, unknown>)[segment];
  }

  return current;
};

export const getEnglishOverrideSource = (
  englishMessages: EnglishMessages,
  key: string
): string | null => {
  const value = resolvePath(englishMessages, key);

  return typeof value === "string" ? value : null;
};
