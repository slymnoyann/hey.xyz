import type { Locale } from "@/i18n/types";
import { authorPayoutLeaderboardPageDe } from "./de";
import type { AuthorPayoutLeaderboardPageContent } from "./en";
import { authorPayoutLeaderboardPage } from "./en";
import { authorPayoutLeaderboardPageEs } from "./es";
import { authorPayoutLeaderboardPageFr } from "./fr";
import { authorPayoutLeaderboardPageId } from "./id";
import { authorPayoutLeaderboardPageJa } from "./ja";
import { authorPayoutLeaderboardPageMs } from "./ms";
import { authorPayoutLeaderboardPageRu } from "./ru";
import { authorPayoutLeaderboardPageTa } from "./ta";
import { authorPayoutLeaderboardPageTr } from "./tr";
import { authorPayoutLeaderboardPageUk } from "./uk";
import { authorPayoutLeaderboardPageVi } from "./vi";
import { authorPayoutLeaderboardPageZh } from "./zh";

const leaderboardByLocale: Record<Locale, AuthorPayoutLeaderboardPageContent> =
  {
    de: authorPayoutLeaderboardPageDe,
    en: authorPayoutLeaderboardPage,
    es: authorPayoutLeaderboardPageEs,
    fr: authorPayoutLeaderboardPageFr,
    id: authorPayoutLeaderboardPageId,
    ja: authorPayoutLeaderboardPageJa,
    ms: authorPayoutLeaderboardPageMs,
    ru: authorPayoutLeaderboardPageRu,
    ta: authorPayoutLeaderboardPageTa,
    tr: authorPayoutLeaderboardPageTr,
    uk: authorPayoutLeaderboardPageUk,
    vi: authorPayoutLeaderboardPageVi,
    zh: authorPayoutLeaderboardPageZh
  };

export const getAuthorPayoutLeaderboardPage = (
  locale: Locale
): AuthorPayoutLeaderboardPageContent =>
  leaderboardByLocale[locale] ?? authorPayoutLeaderboardPage;

export type { AuthorPayoutLeaderboardPageContent };
