import { createPageContent } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";
import type { UserRewardsLeaderboardPageContent } from "./en";
import { userRewardsLeaderboardPage as userRewardsLeaderboardContentEn } from "./en";

export type { UserRewardsLeaderboardPageContent };

/** Only English ships in the page chunk; the rest load with the route. */
export const userRewardsLeaderboardContent =
  createPageContent<UserRewardsLeaderboardPageContent>({
    fallback: userRewardsLeaderboardContentEn,
    loaders: {
      de: () =>
        import("./de").then((module) => module.userRewardsLeaderboardPageDe),
      en: () => Promise.resolve(userRewardsLeaderboardContentEn),
      es: () =>
        import("./es").then((module) => module.userRewardsLeaderboardPageEs),
      fr: () =>
        import("./fr").then((module) => module.userRewardsLeaderboardPageFr),
      id: () =>
        import("./id").then((module) => module.userRewardsLeaderboardPageId),
      ja: () =>
        import("./ja").then((module) => module.userRewardsLeaderboardPageJa),
      ms: () =>
        import("./ms").then((module) => module.userRewardsLeaderboardPageMs),
      ru: () =>
        import("./ru").then((module) => module.userRewardsLeaderboardPageRu),
      ta: () =>
        import("./ta").then((module) => module.userRewardsLeaderboardPageTa),
      tr: () =>
        import("./tr").then((module) => module.userRewardsLeaderboardPageTr),
      uk: () =>
        import("./uk").then((module) => module.userRewardsLeaderboardPageUk),
      vi: () =>
        import("./vi").then((module) => module.userRewardsLeaderboardPageVi),
      zh: () =>
        import("./zh").then((module) => module.userRewardsLeaderboardPageZh)
    }
  });

export const getUserRewardsLeaderboardPage = (
  locale: Locale
): UserRewardsLeaderboardPageContent =>
  userRewardsLeaderboardContent.get(locale);
