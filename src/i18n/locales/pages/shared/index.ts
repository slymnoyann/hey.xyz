import type { Locale } from "@/i18n/types";
import { pagesSharedDe } from "./de";
import type { PagesSharedContent } from "./en";
import { pagesSharedEn } from "./en";
import { pagesSharedEs } from "./es";
import { pagesSharedFr } from "./fr";
import { pagesSharedId } from "./id";
import { pagesSharedJa } from "./ja";
import { pagesSharedMs } from "./ms";
import { pagesSharedRu } from "./ru";
import { pagesSharedTa } from "./ta";
import { pagesSharedTr } from "./tr";
import { pagesSharedUk } from "./uk";
import { pagesSharedVi } from "./vi";
import { pagesSharedZh } from "./zh";

const sharedByLocale: Record<Locale, PagesSharedContent> = {
  de: pagesSharedDe,
  en: pagesSharedEn,
  es: pagesSharedEs,
  fr: pagesSharedFr,
  id: pagesSharedId,
  ja: pagesSharedJa,
  ms: pagesSharedMs,
  ru: pagesSharedRu,
  ta: pagesSharedTa,
  tr: pagesSharedTr,
  uk: pagesSharedUk,
  vi: pagesSharedVi,
  zh: pagesSharedZh
};

export const getPagesShared = (locale: Locale): PagesSharedContent =>
  sharedByLocale[locale] ?? pagesSharedEn;

export type { PagesSharedContent };
