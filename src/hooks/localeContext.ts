import { type Context, createContext } from "react";
import type { TranslationKey } from "@/i18n/createTranslator";
import type { Locale } from "@/i18n/types";

export interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
}

type LocaleContextType = Context<LocaleContextValue | null>;

const createLocaleContext = (): LocaleContextType =>
  createContext<LocaleContextValue | null>(null);

const devGlobal = globalThis as typeof globalThis & {
  __heyLocaleContext?: LocaleContextType;
};

/**
 * Leaf module, so editing a locale catalog does not recreate the context. Vite
 * can still load this file twice in dev, once under a `?t=` URL, and two
 * contexts make `useLocale` throw inside a mounted provider. Dev therefore
 * shares one instance across copies; production has a single copy.
 */
export const LocaleContext: LocaleContextType = import.meta.env.DEV
  ? (devGlobal.__heyLocaleContext ??= createLocaleContext())
  : createLocaleContext();
