import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { DeveloperPageContent } from "./en";
import { developerPage as developerContentEn } from "./en";

export type { DeveloperPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const developerContent = createPageContent<DeveloperPageContent>({
  fallback: developerContentEn,
  loaders: {
    de: () => Promise.resolve(developerContentEn),
    en: () => Promise.resolve(developerContentEn),
    es: () => Promise.resolve(developerContentEn),
    fr: () => Promise.resolve(developerContentEn),
    id: () => Promise.resolve(developerContentEn),
    ja: () => Promise.resolve(developerContentEn),
    ms: () => Promise.resolve(developerContentEn),
    ru: () => Promise.resolve(developerContentEn),
    ta: () => Promise.resolve(developerContentEn),
    tr: () => import("./tr").then((module) => module.developerPageTr),
    uk: () => Promise.resolve(developerContentEn),
    vi: () => Promise.resolve(developerContentEn),
    zh: () => Promise.resolve(developerContentEn)
  }
});

export const getDeveloperPage = (locale: Locale): DeveloperPageContent =>
  developerContent.get(locale);
