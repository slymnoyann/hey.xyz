import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { SupportPageContent } from "./en";
import { supportPage as supportContentEn } from "./en";

export type { SupportPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const supportContent = createPageContent<SupportPageContent>({
  fallback: supportContentEn,
  loaders: {
    de: () => import("./de").then((module) => module.supportPageDe),
    en: () => Promise.resolve(supportContentEn),
    es: () => import("./es").then((module) => module.supportPageEs),
    fr: () => import("./fr").then((module) => module.supportPageFr),
    id: () => import("./id").then((module) => module.supportPageId),
    ja: () => import("./ja").then((module) => module.supportPageJa),
    ms: () => import("./ms").then((module) => module.supportPageMs),
    ru: () => import("./ru").then((module) => module.supportPageRu),
    ta: () => import("./ta").then((module) => module.supportPageTa),
    tr: () => import("./tr").then((module) => module.supportPageTr),
    uk: () => import("./uk").then((module) => module.supportPageUk),
    vi: () => import("./vi").then((module) => module.supportPageVi),
    zh: () => import("./zh").then((module) => module.supportPageZh)
  }
});

export const getSupportPage = (locale: Locale): SupportPageContent =>
  supportContent.get(locale);
