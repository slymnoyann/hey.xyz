import { mergeLocaleOverrides } from "@/i18n/mergeLocaleOverrides";
import deOverrides from "@/i18n/overrides/de.json";
import esOverrides from "@/i18n/overrides/es.json";
import frOverrides from "@/i18n/overrides/fr.json";
import idOverrides from "@/i18n/overrides/id.json";
import jaOverrides from "@/i18n/overrides/ja.json";
import msOverrides from "@/i18n/overrides/ms.json";
import ruOverrides from "@/i18n/overrides/ru.json";
import taOverrides from "@/i18n/overrides/ta.json";
import ukOverrides from "@/i18n/overrides/uk.json";
import viOverrides from "@/i18n/overrides/vi.json";
import zhOverrides from "@/i18n/overrides/zh.json";
import type { Locale } from "@/i18n/types";
import deBase from "./de";
import en from "./en";
import esBase from "./es";
import frBase from "./fr";
import idBase from "./id";
import jaBase from "./ja";
import msBase from "./ms";
import ruBase from "./ru";
import taBase from "./ta";
import tr from "./tr";
import ukBase from "./uk";
import viBase from "./vi";
import zhBase from "./zh";

const locales = {
  de: mergeLocaleOverrides(deBase, deOverrides),
  en,
  es: mergeLocaleOverrides(esBase, esOverrides),
  fr: mergeLocaleOverrides(frBase, frOverrides),
  id: mergeLocaleOverrides(idBase, idOverrides),
  ja: mergeLocaleOverrides(jaBase, jaOverrides),
  ms: mergeLocaleOverrides(msBase, msOverrides),
  ru: mergeLocaleOverrides(ruBase, ruOverrides),
  ta: mergeLocaleOverrides(taBase, taOverrides),
  tr,
  uk: mergeLocaleOverrides(ukBase, ukOverrides),
  vi: mergeLocaleOverrides(viBase, viOverrides),
  zh: mergeLocaleOverrides(zhBase, zhOverrides)
} as const satisfies Record<Locale, typeof en>;

export default locales;
