import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { HowItWorksPageContent } from "./en";
import { howItWorksPage as howItWorksContentEn } from "./en";

export type { HowItWorksPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const howItWorksContent = createPageContent<HowItWorksPageContent>({
  fallback: howItWorksContentEn,
  loaders: {
    de: () => import("./de").then((module) => module.howItWorksPageDe),
    en: () => Promise.resolve(howItWorksContentEn),
    es: () => import("./es").then((module) => module.howItWorksPageEs),
    fr: () => import("./fr").then((module) => module.howItWorksPageFr),
    id: () => import("./id").then((module) => module.howItWorksPageId),
    ja: () => import("./ja").then((module) => module.howItWorksPageJa),
    ms: () => import("./ms").then((module) => module.howItWorksPageMs),
    ru: () => import("./ru").then((module) => module.howItWorksPageRu),
    ta: () => import("./ta").then((module) => module.howItWorksPageTa),
    tr: () => import("./tr").then((module) => module.howItWorksPageTr),
    uk: () => import("./uk").then((module) => module.howItWorksPageUk),
    vi: () => import("./vi").then((module) => module.howItWorksPageVi),
    zh: () => import("./zh").then((module) => module.howItWorksPageZh)
  },
  normalize: (page) => ({
    ...page,
    sections: {
      ...page.sections,
      summary: page.sections.summary ?? howItWorksContentEn.sections.summary
    }
  })
});

export const getHowItWorksPage = (locale: Locale): HowItWorksPageContent =>
  howItWorksContent.get(locale);
