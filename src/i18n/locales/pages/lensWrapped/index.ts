import type { Locale } from "@/i18n/types";
import { lensWrappedPageDe } from "./de";
import { type LensWrappedPageContent, lensWrappedPage } from "./en";
import { lensWrappedPageEs } from "./es";
import { lensWrappedPageFr } from "./fr";
import { lensWrappedPageId } from "./id";
import { lensWrappedPageJa } from "./ja";
import { lensWrappedPageMs } from "./ms";
import { lensWrappedPageRu } from "./ru";
import { lensWrappedPageTa } from "./ta";
import { lensWrappedPageTr } from "./tr";
import { lensWrappedPageUk } from "./uk";
import { lensWrappedPageVi } from "./vi";
import { lensWrappedPageZh } from "./zh";

const lensWrappedByLocale: Record<Locale, LensWrappedPageContent> = {
  de: lensWrappedPageDe,
  en: lensWrappedPage,
  es: lensWrappedPageEs,
  fr: lensWrappedPageFr,
  id: lensWrappedPageId,
  ja: lensWrappedPageJa,
  ms: lensWrappedPageMs,
  ru: lensWrappedPageRu,
  ta: lensWrappedPageTa,
  tr: lensWrappedPageTr,
  uk: lensWrappedPageUk,
  vi: lensWrappedPageVi,
  zh: lensWrappedPageZh
};

export const getLensWrappedPage = (locale: Locale): LensWrappedPageContent =>
  lensWrappedByLocale[locale] ?? lensWrappedPage;

export type { LensWrappedPageContent };
