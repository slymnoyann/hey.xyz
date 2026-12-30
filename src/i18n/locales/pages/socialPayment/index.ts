import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { SocialPaymentPageContent } from "./en";
import { socialPaymentPage as socialPaymentContentEn } from "./en";

export type { SocialPaymentPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const socialPaymentContent = createPageContent<SocialPaymentPageContent>(
  {
    fallback: socialPaymentContentEn,
    loaders: {
      de: () => import("./de").then((module) => module.socialPaymentPageDe),
      en: () => Promise.resolve(socialPaymentContentEn),
      es: () => import("./es").then((module) => module.socialPaymentPageEs),
      fr: () => import("./fr").then((module) => module.socialPaymentPageFr),
      id: () => import("./id").then((module) => module.socialPaymentPageId),
      ja: () => import("./ja").then((module) => module.socialPaymentPageJa),
      ms: () => import("./ms").then((module) => module.socialPaymentPageMs),
      ru: () => import("./ru").then((module) => module.socialPaymentPageRu),
      ta: () => import("./ta").then((module) => module.socialPaymentPageTa),
      tr: () => import("./tr").then((module) => module.socialPaymentPageTr),
      uk: () => import("./uk").then((module) => module.socialPaymentPageUk),
      vi: () => import("./vi").then((module) => module.socialPaymentPageVi),
      zh: () => import("./zh").then((module) => module.socialPaymentPageZh)
    }
  }
);

export const getSocialPaymentPage = (
  locale: Locale
): SocialPaymentPageContent => socialPaymentContent.get(locale);
