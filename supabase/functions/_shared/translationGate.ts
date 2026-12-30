/**
 * Server-side mirror of the client translation gate
 * (`src/helpers/translate/detectPostContentLanguage.ts`).
 *
 * A same-language verdict has to be obvious: a script that is most of the
 * letters, or enough distinctive words that they dominate the other languages.
 * One character or two shared function words is not enough, so uncertain posts
 * reach the model instead of being labelled as the reader's language.
 *
 * The client's statistical `franc` pass is deliberately left out, so this gate
 * can never veto content the client would have sent for a legitimate reason.
 */

import { isCommonPhraseContent } from "./commonPhrases.ts";

const boundedWords = (alternatives: string): RegExp =>
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternatives})(?![\\p{L}\\p{N}])`, "iu");

const TURKISH_WORDS = boundedWords(
  "ve|bir|için|icin|bu|degil|değil|gibi|var|yok|ama|ile|sen|ben|biz|onlar|olarak|sonra|daha|çok|cok|gönderi|gonderi|merhaba|selam|nasıl|nasil"
);
const GERMAN_WORDS = boundedWords(
  "und|der|die|das|ist|nicht|ein|eine|ich|wir|sie|aber|auch|für|fur|mit|auf|den|dem|des|zum|zur|wie|ihr|euch|uns|werden|wird|wurde|sind|bin|bist|haben|hat|noch|schon|jetzt|heute|oder|wenn|dass|kein|keine|nur|mich|dich|sich"
);
const FRENCH_WORDS = boundedWords(
  "le|les|des|une|est|pas|pour|avec|dans|sur|qui|mais|nous|vous|très|tres|bonjour|merci|et|du|au|aux|ce|cette|ces|son|sa|ses|ils|elles|donc|car|ne|plus|sans|sous|entre|être|etre|avoir|fait|faire|tout|tous|toute|jour|voir|nouveau|nouvelle|aussi|je|tu|on"
);
const SPANISH_WORDS = boundedWords(
  "el|los|las|por|para|con|pero|más|mas|hola|gracias|está|esta|de|que|en|un|una|del|al|hay|muy|ya|sin|cuando|porque|también|tambien|este|esto|estos|estas|nuestro|nueva|nuevo|acabamos|somos|tiene|tienen|desde|hasta|sobre|todo|todos|bien|aquí|aqui"
);
// Shared Malay/Indonesian function words are not distinctive. Only markers
// that actually separate the two languages can win.
const INDONESIAN_WORDS = boundedWords(
  "tidak|adalah|kamu|bisa|gimana|banget|aja|udah|nggak|gak|kok|sih|deh|nih|dong|kalian"
);
const MALAY_WORDS = boundedWords(
  "boleh|punya|korang|awak|sahaja|kerana|ialah|je|ni|tu|lambat|kitaorang"
);
const UKRAINIAN_WORDS = boundedWords(
  "що|та|це|для|було|буде|можна|дуже|також|але|або|щоб|вже|тут|там|мене|тебе|нам|вам|щось|будь|ласка|погляньте|щойно|новий|нова|нові|рік|року|люди|може|потрібно|сьогодні|дякую|привіт"
);
const RUSSIAN_WORDS = boundedWords(
  "что|это|для|было|будет|можно|очень|также|или|чтобы|уже|здесь|меня|тебя|нам|вам|что-то|будь|здоров|новый|новая|новые|год|года|время|люди|может|нужно|сегодня|спасибо|привет|только|посмотрите|выпустили"
);
const ENGLISH_WORDS = boundedWords(
  "the|and|you|that|with|this|from|have|your|about|what|when|will|they|their|there|been|were|would|could|should|hello|thanks|thank|please|because|people|today|really|something|anything|despite|below|above|after|before|still|says|said|against|between|during|without|within|while|where|which|these|those|other|every|being|make|made|many|very|much|even|such|than|then|them|each|both|through|is|are|was|were|just|out|me|my|our|us|we|its|it|like|want|need|know|think|see|look|going|new|day|time|good|great|love|any|more|most|can|do|does|did|has|had|am|let|make|made|get|got|yes|very|too|much|many|every|still|own|same|both|few|how|why|who|now"
);
const VIETNAMESE_WORDS = boundedWords(
  "là|và|của|không|được|cho|với|này|những|các|một|người|rất|nhưng|đã|sẽ|thì|mà|khi|để|tôi|chúng|bạn|anh|em|cảm|ơn|tốt|mới|nhé|thử|xem|rồi|luôn|quá|từ|nhiều"
);
const UKRAINIAN_CHARS = /[іїєґІЇЄҐ]/;
const CYRILLIC = /[\u0400-\u04ff]/;
const CJK = /[\u4e00-\u9fff]/;
const JAPANESE_KANA = /[\u3040-\u30ff]/;
const TAMIL = /[\u0b80-\u0bff]/;
const VIETNAMESE_DIACRITICS =
  /[ăâđêôơưĂÂĐÊÔƠƯàảãạáằẳẵặắầẩẫậấèẻẽẹéềểễệếìỉĩịíòỏõọóồổỗộốờởỡợớùủũụúừửữựứỳỷỹỵý]/;

const SCRIPT_MAJORITY = 0.6;
const MIN_WORD_HITS = 3;
/** A short post has too few words for three hits to be a fair bar. */
const MIN_WORD_HITS_SHORT = 2;
const SHORT_SAMPLE_WORDS = 12;
const MIN_WORD_DENSITY = 0.15;
const MIN_SCORE_MARGIN = 2;
const MIN_UKRAINIAN_CHARS = 1;
const MIN_VIETNAMESE_EXCLUSIVE = 1;
/** Vietnamese marks a tone on most syllables; three is an ordinary sentence. */
const MIN_VIETNAMESE_TONES = 3;

const WORD_PATTERNS: Record<string, RegExp> = {
  de: GERMAN_WORDS,
  en: ENGLISH_WORDS,
  es: SPANISH_WORDS,
  fr: FRENCH_WORDS,
  id: INDONESIAN_WORDS,
  ms: MALAY_WORDS,
  ru: RUSSIAN_WORDS,
  tr: TURKISH_WORDS,
  uk: UKRAINIAN_WORDS,
  vi: VIETNAMESE_WORDS
};

/**
 * Characters only one UI language writes. They count as evidence next to the
 * word lists, so a short post is recognised from its orthography alone instead
 * of waiting for three function words. `ü`/`ö` and `é` are left out on purpose:
 * they are shared between German/Turkish and French/Spanish.
 */
const LOCALE_SIGNALS: Record<string, RegExp> = {
  de: /[ßẞ]/gu,
  es: /[ñÑ¿¡]/gu,
  fr: /[œŒ]/gu,
  tr: /[ığşİĞŞ]/gu,
  uk: /[іїєґІЇЄҐ]/gu,
  vi: /[đơưĐƠƯờởỡợớửữựứằẳẵặắ]/gu
};

const WORD_LOCALES = Object.keys(WORD_PATTERNS);

const normalizeDetectionSample = (content: string): string =>
  content
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/@\w+/g, " ")
    .replace(/#\w+/g, " ")
    .replace(/:([a-z0-9_]+):/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

const countMatches = (sample: string, pattern: RegExp): number => {
  const flags = pattern.flags.includes("g")
    ? pattern.flags
    : `${pattern.flags}g`;

  return sample.match(new RegExp(pattern.source, flags))?.length ?? 0;
};

const scriptShare = (sample: string, pattern: RegExp): number => {
  const letters = sample.match(/\p{L}/gu);

  if (!letters?.length) {
    return 0;
  }

  return countMatches(sample, pattern) / letters.length;
};

/** Crypto slang greetings — not real prose; never worth a translation call. */
const isGreetingSlangSample = (sample: string): boolean => {
  const tokens = sample
    .replace(/\p{Extended_Pictographic}/gu, " ")
    .replace(/[^\p{L}\s]/gu, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return (
    tokens.length > 0 &&
    tokens.every((token) => token === "gm" || token === "gn")
  );
};

/**
 * A letter count is a bad length proxy for scripts that write a sentence in a
 * few characters: "关关难过关关过" is a complete line in seven Han characters,
 * and the eight-letter rule vetoed it before it could ever be translated.
 */
const MIN_LATIN_LETTERS = 8;
const MIN_CJK_LETTERS = 3;
const CJK_SAMPLE = /[\u3040-\u30ff\u4e00-\u9fff\u0b80-\u0bff]/;

export const hasTranslatableText = (content: string): boolean => {
  const sample = normalizeDetectionSample(content);

  // Slang-only posts ("gm", "LFG DYOR NFA") are readable as written; the
  // model can only return them unchanged or mistranslate the greeting.
  if (
    !sample ||
    isGreetingSlangSample(sample) ||
    isCommonPhraseContent(sample)
  ) {
    return false;
  }

  const letterCount = sample.match(/\p{L}/gu)?.length ?? 0;
  // Too short to be meaningful prose (also covers "hi", "ok", "hello").
  const minLetters = CJK_SAMPLE.test(sample)
    ? MIN_CJK_LETTERS
    : MIN_LATIN_LETTERS;

  return letterCount >= minLetters;
};

/**
 * The language the gate can name from the text alone. Used to keep a packed
 * translation call single-language, so one post's source language can never be
 * stamped on another.
 */
export const detectConfidentSourceLocale = (content: string): string | null => {
  const sample = normalizeDetectionSample(content);

  if (!sample) {
    return null;
  }

  return dominantScriptLocale(sample) ?? confidentWordLocale(sample);
};

const dominantScriptLocale = (sample: string): string | null => {
  if (scriptShare(sample, JAPANESE_KANA) >= SCRIPT_MAJORITY) {
    return "ja";
  }

  if (scriptShare(sample, CJK) >= SCRIPT_MAJORITY) {
    return "zh";
  }

  if (scriptShare(sample, TAMIL) >= SCRIPT_MAJORITY) {
    return "ta";
  }

  // Vietnamese tones sit on a minority of the letters in an ordinary sentence,
  // so a 60% share only ever matched heavily accented fragments.
  if (
    scriptShare(sample, VIETNAMESE_DIACRITICS) >= SCRIPT_MAJORITY ||
    (countMatches(sample, LOCALE_SIGNALS.vi) >= MIN_VIETNAMESE_EXCLUSIVE &&
      countMatches(sample, VIETNAMESE_DIACRITICS) >= MIN_VIETNAMESE_TONES)
  ) {
    return "vi";
  }

  if (scriptShare(sample, CYRILLIC) >= SCRIPT_MAJORITY) {
    if (countMatches(sample, UKRAINIAN_CHARS) >= MIN_UKRAINIAN_CHARS) {
      return "uk";
    }

    // The alphabet is shared, so only distinctive vocabulary can separate the
    // pair. A Russian post will not contain "що" or "будь ласка".
    const ukrainianHits = countMatches(sample, UKRAINIAN_WORDS);
    const russianHits = countMatches(sample, RUSSIAN_WORDS);

    if (ukrainianHits >= MIN_WORD_HITS_SHORT && ukrainianHits > russianHits) {
      return "uk";
    }

    return "ru";
  }

  return null;
};

/**
 * Words *and* exclusive orthography score together, so a one-line post is
 * recognised from a handful of signals instead of being handed to the model.
 * Two languages that both fit stay undecided, and undecided means "translate".
 */ const confidentWordLocale = (sample: string): string | null => {
  const totalWords = sample
    .split(/\s+/)
    .filter((token) => /\p{L}/u.test(token)).length;

  if (!totalWords) {
    return null;
  }

  const ranked = WORD_LOCALES.map((locale) => {
    const signal = LOCALE_SIGNALS[locale];

    return {
      hits:
        countMatches(sample, WORD_PATTERNS[locale]) +
        (signal ? countMatches(sample, signal) : 0),
      locale
    };
  }).sort((first, second) => second.hits - first.hits);

  const best = ranked[0];
  const runnerUp = ranked[1]?.hits ?? 0;
  const minHits =
    totalWords <= SHORT_SAMPLE_WORDS ? MIN_WORD_HITS_SHORT : MIN_WORD_HITS;

  if (!best || best.hits < minHits) {
    return null;
  }

  if (best.hits / totalWords < MIN_WORD_DENSITY) {
    return null;
  }

  if (runnerUp > 0 && best.hits < runnerUp * MIN_SCORE_MARGIN) {
    return null;
  }

  return best.locale;
};

const GERMAN_CHARS = /[äöüßÄÖÜ]/;

const isLatinAsciiSample = (sample: string): boolean => {
  const letters = sample.replace(/[^\p{L}]/gu, "");

  if (!letters.length) {
    return false;
  }

  // biome-ignore lint/suspicious/noControlCharactersInRegex: ASCII range bound
  const asciiLetters = letters.replace(/[^\x00-\x7F]/g, "");

  return asciiLetters.length / letters.length >= 0.9;
};

/**
 * Bare ASCII used to mean English, which filed unaccented Indonesian, Malay and
 * Turkish posts as the reader's own language. An English word is now required;
 * anything else stays undecided so it reaches the model.
 */
const detectLatinAsciiLocale = (sample: string): string | null => {
  if (!isLatinAsciiSample(sample) || GERMAN_CHARS.test(sample)) {
    return null;
  }

  // Any other Latin-script language with two function words of its own is not
  // "plain English": an umlaut-free German poll ("Was denkt ihr, wie … wird?
  // Werden wir") read as English through "was", so it was never translated for
  // English readers and its untranslated paragraph passed every check.
  const foreignHits = Math.max(
    ...(["de", "es", "fr", "id", "ms", "tr", "vi"] as const).map((locale) =>
      countMatches(sample, WORD_PATTERNS[locale])
    )
  );

  if (foreignHits >= 2) {
    return null;
  }

  return countMatches(sample, ENGLISH_WORDS) >= 1 ? "en" : null;
};

/**
 * True only when the sample is unmistakably `targetLocale`. A dominant script
 * wins outright. Otherwise the target language's words must be dense and at
 * least twice the next language. Anything less is uncertain and should be
 * translated.
 */
export const isConfidentlyTargetLocale = (
  sample: string,
  targetLocale: string
): boolean => {
  const scriptLocale = dominantScriptLocale(sample);

  if (scriptLocale) {
    return scriptLocale === targetLocale;
  }

  const wordLocale = confidentWordLocale(sample);

  if (wordLocale) {
    return wordLocale === targetLocale;
  }

  // Bare ASCII still has to prove it is English: a Spanish or Indonesian post
  // without much accentuation used to be filed as "already in your language".
  return detectLatinAsciiLocale(sample) === targetLocale;
};

/**
 * True when the content carries enough signal to be read as the target
 * language. Used by the translation core to tell a paragraph the provider left
 * in the source language apart from one it correctly returned unchanged.
 */
export const looksLikeTargetLocale = (
  content: string,
  targetLocale: string
): boolean =>
  isConfidentlyTargetLocale(normalizeDetectionSample(content), targetLocale);

export interface TranslationGateVerdict {
  reason: "not-translatable" | "same-language";
  sourceLocale: string | null;
}

/**
 * Returns a verdict when the content must not reach DeepSeek, or `null` when it
 * should be translated. Manual confirmation bypasses only the same-language
 * branch, so the model can agree before the reader is told.
 */
export const getTranslationGateVerdict = (
  content: string,
  targetLocale: string
): TranslationGateVerdict | null => {
  const trimmed = content.trim();

  if (!trimmed || !hasTranslatableText(trimmed)) {
    return { reason: "not-translatable", sourceLocale: null };
  }

  if (
    isConfidentlyTargetLocale(normalizeDetectionSample(trimmed), targetLocale)
  ) {
    return { reason: "same-language", sourceLocale: targetLocale };
  }

  return null;
};
