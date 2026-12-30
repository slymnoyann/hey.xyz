import {
  getEnglishMessages,
  getLoadedLocaleMessages
} from "@/i18n/localeRegistry";
import type en from "@/i18n/locales/en";
import type { Locale } from "@/i18n/types";

type Join<K extends string, P extends string> = P extends "" ? K : `${K}.${P}`;

type Paths<T, Depth extends number[] = []> = Depth["length"] extends 10
  ? never
  : T extends object
    ? {
        [K in keyof T & string]: T[K] extends object
          ? Join<K, Paths<T[K], [...Depth, 0]>>
          : K;
      }[keyof T & string]
    : never;

export type TranslationKey = Paths<typeof en>;

const getMessage = (messages: typeof en, key: TranslationKey): string => {
  const segments = key.split(".");
  let current: unknown = messages;

  for (const segment of segments) {
    if (!current || typeof current !== "object" || !(segment in current)) {
      return key;
    }

    current = (current as Record<string, unknown>)[segment];
  }

  return typeof current === "string" ? current : key;
};

export const createTranslator =
  (locale: Locale) =>
  (key: TranslationKey): string => {
    const messages = getLoadedLocaleMessages(locale);

    if (messages) {
      const message = getMessage(messages, key);

      if (message !== key) {
        return message;
      }
    }

    const englishMessages = getEnglishMessages();

    if (!englishMessages) {
      return key;
    }

    return getMessage(englishMessages, key);
  };
