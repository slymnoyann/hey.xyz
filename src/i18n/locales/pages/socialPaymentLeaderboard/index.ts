import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { SocialPaymentLeaderboardPageContent } from "./en";
import { socialPaymentLeaderboardPage as socialPaymentLeaderboardContentEn } from "./en";

export type { SocialPaymentLeaderboardPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const socialPaymentLeaderboardContent =
  createPageContent<SocialPaymentLeaderboardPageContent>({
    fallback: socialPaymentLeaderboardContentEn,
    loaders: {
      de: () =>
        import("./de").then((module) => module.socialPaymentLeaderboardPageDe),
      en: () => Promise.resolve(socialPaymentLeaderboardContentEn),
      es: () =>
        import("./es").then((module) => module.socialPaymentLeaderboardPageEs),
      fr: () =>
        import("./fr").then((module) => module.socialPaymentLeaderboardPageFr),
      id: () =>
        import("./id").then((module) => module.socialPaymentLeaderboardPageId),
      ja: () =>
        import("./ja").then((module) => module.socialPaymentLeaderboardPageJa),
      ms: () =>
        import("./ms").then((module) => module.socialPaymentLeaderboardPageMs),
      ru: () =>
        import("./ru").then((module) => module.socialPaymentLeaderboardPageRu),
      ta: () =>
        import("./ta").then((module) => module.socialPaymentLeaderboardPageTa),
      tr: () =>
        import("./tr").then((module) => module.socialPaymentLeaderboardPageTr),
      uk: () =>
        import("./uk").then((module) => module.socialPaymentLeaderboardPageUk),
      vi: () =>
        import("./vi").then((module) => module.socialPaymentLeaderboardPageVi),
      zh: () =>
        import("./zh").then((module) => module.socialPaymentLeaderboardPageZh)
    }
  });

export const getSocialPaymentLeaderboardPage = (
  locale: Locale
): SocialPaymentLeaderboardPageContent =>
  socialPaymentLeaderboardContent.get(locale);
