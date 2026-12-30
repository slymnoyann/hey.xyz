import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { ReferralPageContent } from "./en";
import { referralPage as referralContentEn } from "./en";

export type { ReferralPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const referralContent = createPageContent<ReferralPageContent>({
  fallback: referralContentEn,
  loaders: {
    de: () => import("./de").then((module) => module.referralPageDe),
    en: () => Promise.resolve(referralContentEn),
    es: () => import("./es").then((module) => module.referralPageEs),
    fr: () => import("./fr").then((module) => module.referralPageFr),
    id: () => import("./id").then((module) => module.referralPageId),
    ja: () => import("./ja").then((module) => module.referralPageJa),
    ms: () => import("./ms").then((module) => module.referralPageMs),
    ru: () => import("./ru").then((module) => module.referralPageRu),
    ta: () => import("./ta").then((module) => module.referralPageTa),
    tr: () => import("./tr").then((module) => module.referralPageTr),
    uk: () => import("./uk").then((module) => module.referralPageUk),
    vi: () => import("./vi").then((module) => module.referralPageVi),
    zh: () => import("./zh").then((module) => module.referralPageZh)
  }
});

export const getReferralPage = (locale: Locale): ReferralPageContent =>
  referralContent.get(locale);
