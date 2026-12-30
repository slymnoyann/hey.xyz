const LOCALE_LANGUAGE_NAMES = {
  de: "German",
  en: "English",
  es: "Spanish",
  fr: "French",
  id: "Indonesian",
  ja: "Japanese",
  ms: "Malay",
  ru: "Russian",
  ta: "Tamil",
  tr: "Turkish",
  uk: "Ukrainian",
  vi: "Vietnamese",
  zh: "Chinese"
};

export const getLocaleLanguageName = (locale) => {
  return LOCALE_LANGUAGE_NAMES[locale] ?? null;
};

export const isSupportedTranslateLocale = (locale) => {
  return locale in LOCALE_LANGUAGE_NAMES;
};
