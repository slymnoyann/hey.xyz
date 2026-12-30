import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { BotPageContent } from "./en";
import { botPage as botContentEn } from "./en";

export type { BotPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const botContent = createPageContent<BotPageContent>({
  fallback: botContentEn,
  loaders: {
    de: () => Promise.resolve(botContentEn),
    en: () => Promise.resolve(botContentEn),
    es: () => Promise.resolve(botContentEn),
    fr: () => Promise.resolve(botContentEn),
    id: () => Promise.resolve(botContentEn),
    ja: () => Promise.resolve(botContentEn),
    ms: () => Promise.resolve(botContentEn),
    ru: () => Promise.resolve(botContentEn),
    ta: () => Promise.resolve(botContentEn),
    tr: () => import("./tr").then((module) => module.botPageTr),
    uk: () => Promise.resolve(botContentEn),
    vi: () => Promise.resolve(botContentEn),
    zh: () => Promise.resolve(botContentEn)
  }
});

export const getBotPage = (locale: Locale): BotPageContent =>
  botContent.get(locale);
