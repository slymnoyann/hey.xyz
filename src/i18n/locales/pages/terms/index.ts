import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { TermsPageContent } from "./en";
import { termsPage as termsContentEn } from "./en";

export type { TermsPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const termsContent = createPageContent<TermsPageContent>({
  fallback: termsContentEn,
  id: "terms",
  loaders: {
    de: () => import("./de").then((module) => module.termsPageDe),
    en: () => Promise.resolve(termsContentEn),
    es: () => import("./es").then((module) => module.termsPageEs),
    fr: () => import("./fr").then((module) => module.termsPageFr),
    id: () => import("./id").then((module) => module.termsPageId),
    ja: () => import("./ja").then((module) => module.termsPageJa),
    ms: () => import("./ms").then((module) => module.termsPageMs),
    ru: () => import("./ru").then((module) => module.termsPageRu),
    ta: () => import("./ta").then((module) => module.termsPageTa),
    tr: () => import("./tr").then((module) => module.termsPageTr),
    uk: () => import("./uk").then((module) => module.termsPageUk),
    vi: () => import("./vi").then((module) => module.termsPage),
    zh: () => import("./zh").then((module) => module.termsPageZh)
  },
  preferSyncFallback: true
});

export const getTermsPage = (locale: Locale): TermsPageContent =>
  termsContent.get(locale);
