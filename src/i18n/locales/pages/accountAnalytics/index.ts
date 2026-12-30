import type { Locale } from "@/i18n/types";
import { accountAnalyticsPageDe } from "./de";
import { type AccountAnalyticsPageContent, accountAnalyticsPage } from "./en";
import { accountAnalyticsPageEs } from "./es";
import { accountAnalyticsPageFr } from "./fr";
import { accountAnalyticsPageId } from "./id";
import { accountAnalyticsPageJa } from "./ja";
import { accountAnalyticsPageMs } from "./ms";
import { accountAnalyticsPageRu } from "./ru";
import { accountAnalyticsPageTa } from "./ta";
import { accountAnalyticsPageTr } from "./tr";
import { accountAnalyticsPageUk } from "./uk";
import { accountAnalyticsPageVi } from "./vi";
import { accountAnalyticsPageZh } from "./zh";

const accountAnalyticsByLocale: Record<Locale, AccountAnalyticsPageContent> = {
  de: accountAnalyticsPageDe,
  en: accountAnalyticsPage,
  es: accountAnalyticsPageEs,
  fr: accountAnalyticsPageFr,
  id: accountAnalyticsPageId,
  ja: accountAnalyticsPageJa,
  ms: accountAnalyticsPageMs,
  ru: accountAnalyticsPageRu,
  ta: accountAnalyticsPageTa,
  tr: accountAnalyticsPageTr,
  uk: accountAnalyticsPageUk,
  vi: accountAnalyticsPageVi,
  zh: accountAnalyticsPageZh
};

export const getAccountAnalyticsPage = (
  locale: Locale
): AccountAnalyticsPageContent =>
  accountAnalyticsByLocale[locale] ?? accountAnalyticsPage;

export type { AccountAnalyticsPageContent };
