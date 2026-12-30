import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { GuidelinesPageContent } from "./en";
import { guidelinesPage as guidelinesContentEn } from "./en";

export type { GuidelinesPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const guidelinesContent = createPageContent<GuidelinesPageContent>({
  fallback: guidelinesContentEn,
  id: "guidelines",
  loaders: {
    de: () => import("./de").then((module) => module.guidelinesPageDe),
    en: () => Promise.resolve(guidelinesContentEn),
    es: () => import("./es").then((module) => module.guidelinesPageEs),
    fr: () => import("./fr").then((module) => module.guidelinesPageFr),
    id: () => import("./id").then((module) => module.guidelinesPageId),
    ja: () => import("./ja").then((module) => module.guidelinesPageJa),
    ms: () => import("./ms").then((module) => module.guidelinesPageMs),
    ru: () => import("./ru").then((module) => module.guidelinesPageRu),
    ta: () => import("./ta").then((module) => module.guidelinesPageTa),
    tr: () => import("./tr").then((module) => module.guidelinesPageTr),
    uk: () => import("./uk").then((module) => module.guidelinesPageUk),
    vi: () => import("./vi").then((module) => module.guidelinesPageVi),
    zh: () => import("./zh").then((module) => module.guidelinesPageZh)
  },
  preferSyncFallback: true
});

export const getGuidelinesPage = (locale: Locale): GuidelinesPageContent =>
  guidelinesContent.get(locale);
