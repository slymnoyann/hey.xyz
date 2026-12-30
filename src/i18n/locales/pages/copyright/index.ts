import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { CopyrightPageContent } from "./en";
import { copyrightPage as copyrightContentEn } from "./en";

export type { CopyrightPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const copyrightContent = createPageContent<CopyrightPageContent>({
  fallback: copyrightContentEn,
  id: "copyright",
  loaders: {
    de: () => import("./de").then((module) => module.copyrightPageDe),
    en: () => Promise.resolve(copyrightContentEn),
    es: () => import("./es").then((module) => module.copyrightPageEs),
    fr: () => import("./fr").then((module) => module.copyrightPageFr),
    id: () => import("./id").then((module) => module.copyrightPageId),
    ja: () => import("./ja").then((module) => module.copyrightPageJa),
    ms: () => import("./ms").then((module) => module.copyrightPageMs),
    ru: () => import("./ru").then((module) => module.copyrightPageRu),
    ta: () => import("./ta").then((module) => module.copyrightPageTa),
    tr: () => import("./tr").then((module) => module.copyrightPageTr),
    uk: () => import("./uk").then((module) => module.copyrightPageUk),
    vi: () => import("./vi").then((module) => module.copyrightPageVi),
    zh: () => import("./zh").then((module) => module.copyrightPageZh)
  },
  preferSyncFallback: true
});

export const getCopyrightPage = (locale: Locale): CopyrightPageContent =>
  copyrightContent.get(locale);
