import type { Locale } from "@/i18n/types";

/**
 * Source names in the grammatical form that "translated from X" requires.
 *
 * Interpolating a nominative language name produces "İngilizce dilinden
 * çevrildi", "Переведено с английский", "ஆங்கிலம் மொழியிலிருந்து",
 * "Traduit depuis Anglais" and "Traducido del Inglés", which read as machine
 * output. These locales need the oblique or lower-cased form instead, so the
 * "translatedFrom" templates for them are written as `"<case form> <verb>"`.
 */
const SOURCE_LANGUAGE_FORMS: Partial<
  Record<Locale, Partial<Record<Locale, string>>>
> = {
  es: {
    de: "alemán",
    en: "inglés",
    es: "español",
    fr: "francés",
    id: "indonesio",
    ja: "japonés",
    ms: "malayo",
    ru: "ruso",
    ta: "tamil",
    tr: "turco",
    uk: "ucraniano",
    vi: "vietnamita",
    zh: "chino"
  },
  fr: {
    de: "l'allemand",
    en: "l'anglais",
    es: "l'espagnol",
    fr: "le français",
    id: "l'indonésien",
    ja: "le japonais",
    ms: "le malais",
    ru: "le russe",
    ta: "le tamoul",
    tr: "le turc",
    uk: "l'ukrainien",
    vi: "le vietnamien",
    zh: "le chinois"
  },
  id: {
    de: "bahasa Jerman",
    en: "bahasa Inggris",
    es: "bahasa Spanyol",
    fr: "bahasa Prancis",
    id: "bahasa Indonesia",
    ja: "bahasa Jepang",
    ms: "bahasa Melayu",
    ru: "bahasa Rusia",
    ta: "bahasa Tamil",
    tr: "bahasa Turki",
    uk: "bahasa Ukraina",
    vi: "bahasa Vietnam",
    zh: "bahasa Mandarin"
  },
  ms: {
    de: "bahasa Jerman",
    en: "bahasa Inggeris",
    es: "bahasa Sepanyol",
    fr: "bahasa Perancis",
    id: "bahasa Indonesia",
    ja: "bahasa Jepun",
    ms: "bahasa Melayu",
    ru: "bahasa Rusia",
    ta: "bahasa Tamil",
    tr: "bahasa Turki",
    uk: "bahasa Ukraine",
    vi: "bahasa Vietnam",
    zh: "bahasa Cina"
  },
  ru: {
    de: "с немецкого",
    en: "с английского",
    es: "с испанского",
    fr: "с французского",
    id: "с индонезийского",
    ja: "с японского",
    ms: "с малайского",
    ru: "с русского",
    ta: "с тамильского",
    tr: "с турецкого",
    uk: "с украинского",
    vi: "с вьетнамского",
    zh: "с китайского"
  },
  ta: {
    de: "ஜெர்மனியிலிருந்து",
    en: "ஆங்கிலத்திலிருந்து",
    es: "ஸ்பானிஷிலிருந்து",
    fr: "பிரெஞ்சிலிருந்து",
    id: "இந்தோனேசியத்திலிருந்து",
    ja: "ஜப்பானியத்திலிருந்து",
    ms: "மலாயிலிருந்து",
    ru: "ரஷ்யத்திலிருந்து",
    ta: "தமிழிலிருந்து",
    tr: "துருக்கியிலிருந்து",
    uk: "உக்ரேனியத்திலிருந்து",
    vi: "வியட்நாமியத்திலிருந்து",
    zh: "சீனத்திலிருந்து"
  },
  tr: {
    de: "Almancadan",
    en: "İngilizceden",
    es: "İspanyolcadan",
    fr: "Fransızcadan",
    id: "Endonezceden",
    ja: "Japoncadan",
    ms: "Malaycadan",
    ru: "Rusçadan",
    ta: "Tamilceden",
    tr: "Türkçeden",
    uk: "Ukraynacadan",
    vi: "Vietnamcadan",
    zh: "Çinceden"
  },
  uk: {
    de: "з німецької",
    en: "з англійської",
    es: "з іспанської",
    fr: "з французької",
    id: "з індонезійської",
    ja: "з японської",
    ms: "з малайської",
    ru: "з російської",
    ta: "з тамільської",
    tr: "з турецької",
    uk: "з української",
    vi: "з в'єтнамської",
    zh: "з китайської"
  },
  vi: {
    de: "tiếng Đức",
    en: "tiếng Anh",
    es: "tiếng Tây Ban Nha",
    fr: "tiếng Pháp",
    id: "tiếng Indonesia",
    ja: "tiếng Nhật",
    ms: "tiếng Mã Lai",
    ru: "tiếng Nga",
    ta: "tiếng Tamil",
    tr: "tiếng Thổ Nhĩ Kỳ",
    uk: "tiếng Ukraina",
    vi: "tiếng Việt",
    zh: "tiếng Trung"
  }
};

export const getSourceLanguageForm = (
  sourceCode: string | null | undefined,
  displayLocale: Locale
): string | null => {
  if (!sourceCode) {
    return null;
  }

  const forms = SOURCE_LANGUAGE_FORMS[displayLocale];

  if (!forms) {
    return null;
  }

  const primary = sourceCode.trim().toLowerCase().split("-")[0];

  return forms[primary as Locale] ?? null;
};

export const hasSourceLanguageForms = (displayLocale: Locale): boolean =>
  Boolean(SOURCE_LANGUAGE_FORMS[displayLocale]);
