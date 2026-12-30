import type { Locale } from "@/i18n/types";
import { referralSettingsPageDe } from "./de";
import type { ReferralSettingsPageContent } from "./en";
import { referralSettingsPage } from "./en";
import { referralSettingsPageEs } from "./es";
import { referralSettingsPageFr } from "./fr";
import { referralSettingsPageId } from "./id";
import { referralSettingsPageJa } from "./ja";
import { referralSettingsPageMs } from "./ms";
import { referralSettingsPageRu } from "./ru";
import { referralSettingsPageTa } from "./ta";
import { referralSettingsPageTr } from "./tr";
import { referralSettingsPageUk } from "./uk";
import { referralSettingsPageVi } from "./vi";
import { referralSettingsPageZh } from "./zh";

const referralSettingsByLocale: Record<Locale, ReferralSettingsPageContent> = {
  de: referralSettingsPageDe,
  en: referralSettingsPage,
  es: referralSettingsPageEs,
  fr: referralSettingsPageFr,
  id: referralSettingsPageId,
  ja: referralSettingsPageJa,
  ms: referralSettingsPageMs,
  ru: referralSettingsPageRu,
  ta: referralSettingsPageTa,
  tr: referralSettingsPageTr,
  uk: referralSettingsPageUk,
  vi: referralSettingsPageVi,
  zh: referralSettingsPageZh
};

export const getReferralSettingsPage = (
  locale: Locale
): ReferralSettingsPageContent =>
  referralSettingsByLocale[locale] ?? referralSettingsPage;

export type { ReferralSettingsPageContent };
