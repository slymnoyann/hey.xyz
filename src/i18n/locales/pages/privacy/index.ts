import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { PrivacyPageContent } from "./en";
import { privacyPage as privacyContentEn } from "./en";

export type { PrivacyPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const privacyContent = createPageContent<PrivacyPageContent>({
  fallback: privacyContentEn,
  id: "privacy",
  loaders: {
    de: () => import("./de").then((module) => module.privacyPageDe),
    en: () => Promise.resolve(privacyContentEn),
    es: () => import("./es").then((module) => module.privacyPageEs),
    fr: () => import("./fr").then((module) => module.privacyPageFr),
    id: () => import("./id").then((module) => module.privacyPageId),
    ja: () => import("./ja").then((module) => module.privacyPageJa),
    ms: () => import("./ms").then((module) => module.privacyPageMs),
    ru: () => import("./ru").then((module) => module.privacyPageRu),
    ta: () => import("./ta").then((module) => module.privacyPageTa),
    tr: () => import("./tr").then((module) => module.privacyPageTr),
    uk: () => import("./uk").then((module) => module.privacyPageUk),
    vi: () => import("./vi").then((module) => module.privacyPage),
    zh: () => import("./zh").then((module) => module.privacyPageZh)
  },
  preferSyncFallback: true
});

export const getPrivacyPage = (locale: Locale): PrivacyPageContent =>
  privacyContent.get(locale);
