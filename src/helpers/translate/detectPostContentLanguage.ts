import { isGreetingSlangContent } from "@/helpers/isGreetingSlangContent";
import { isTraditionalChinese } from "@/helpers/translate/chineseScript";
import { isCommonPhraseContent } from "@/helpers/translate/commonPhrases";
import type { Locale } from "@/i18n/types";

type FrancDetect = (
  sample: string,
  options: { minLength: number; only: string[] }
) => string;

let francDetect: FrancDetect | null = null;
let francLoadPromise: Promise<void> | null = null;

const ensureFrancLoaded = (): void => {
  if (francDetect || francLoadPromise) {
    return;
  }

  francLoadPromise = import("franc-min")
    .then((mod) => {
      francDetect = mod.franc;
    })
    .catch(() => {
      francLoadPromise = null;
    });
};

const FRANC_TO_LOCALE: Record<string, Locale> = {
  cmn: "zh",
  deu: "de",
  eng: "en",
  fra: "fr",
  ind: "id",
  jpn: "ja",
  msa: "ms",
  rus: "ru",
  spa: "es",
  tam: "ta",
  tur: "tr",
  ukr: "uk",
  vie: "vi",
  zho: "zh"
};

const FRANC_SUPPORTED_CODES = Object.keys(FRANC_TO_LOCALE);
const FRANC_MIN_SAMPLE_LENGTH = 8;
const FRANC_MIN_CONFIDENT_LENGTH = 100;

/**
 * Word lists are sets looked up per token. As one case-insensitive Unicode
 * alternation per language, compiling and scanning them froze the first paint
 * of every feed (~70 ms on a phone for ten posts).
 */
const boundedWords = (alternatives: string): ReadonlySet<string> =>
  new Set(alternatives.split("|"));

const TURKISH_WORDS = boundedWords(
  "ve|bir|için|icin|bu|degil|değil|gibi|var|yok|ama|ile|sen|ben|biz|onlar|olarak|sonra|daha|çok|cok|gönderi|gonderi|merhaba|selam|nasıl|nasil"
);
const GERMAN_CHARS = /[äöüß]/;
const GERMAN_WORDS = boundedWords(
  "und|der|die|das|ist|nicht|ein|eine|ich|wir|sie|aber|auch|für|fur|mit|auf|den|dem|des|zum|zur"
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
// `і`/`ї`/`є`/`ґ` do not exist in Russian, and `и`/`е`/`ы` cannot separate the
// pair, so Ukrainian needs its own vocabulary once the letters say nothing.
const UKRAINIAN_WORDS = boundedWords(
  "що|та|це|для|було|буде|можна|дуже|також|але|або|щоб|вже|тут|там|мене|тебе|нам|вам|щось|будь|ласка|погляньте|щойно|новий|нова|нові|рік|року|люди|може|потрібно|сьогодні|дякую|привіт"
);
const RUSSIAN_WORDS = boundedWords(
  "что|это|для|было|будет|можно|очень|также|или|чтобы|уже|здесь|меня|тебя|нам|вам|что-то|будь|здоров|новый|новая|новые|год|года|время|люди|может|нужно|сегодня|спасибо|привет|только|посмотрите|выпустили"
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
const ENGLISH_WORDS = boundedWords(
  "the|and|you|that|with|this|from|have|your|about|what|when|will|they|their|there|been|were|would|could|should|hello|thanks|thank|please|because|people|today|really|something|anything|despite|below|above|after|before|still|says|said|against|between|during|without|within|while|where|which|these|those|other|every|being|make|made|many|very|much|even|such|than|then|them|each|both|through|is|are|was|were|just|out|me|my|our|us|we|its|it|like|want|need|know|think|see|look|going|new|day|time|good|great|love|any|more|most|can|do|does|did|has|had|am|let|make|made|get|got|yes|very|too|much|many|every|still|own|same|both|few|how|why|who|now"
);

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

const WORD_PATTERNS: Partial<Record<Locale, ReadonlySet<string>>> = {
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
 * word lists, so a short post ("Yeni güncellemeyi yayınladık") is recognised
 * from its orthography alone instead of waiting for three function words.
 *
 * Only genuinely exclusive characters are listed: `ü`/`ö` are German *and*
 * Turkish, `é` is French *and* Spanish, so including them would let a Turkish
 * sentence score German. `ß`, `ñ`, `¿`, `¡`, `ç`, `œ`, `ı`, `ğ`, `ş`, `і`, `ї`,
 * `є`, `ґ` and the Vietnamese `đ`/`ơ`/`ư` families belong to a single language
 * of this set.
 */
const LOCALE_SIGNALS: Partial<Record<Locale, RegExp>> = {
  de: /[ßẞ]/gu,
  es: /[ñÑ¿¡]/gu,
  fr: /[œŒ]/gu,
  tr: /[ığşİĞŞ]/gu,
  uk: /[іїєґІЇЄҐ]/gu,
  vi: /[đơưĐƠƯờởỡợớửữựứằẳẵặắ]/gu
};

const WORD_LOCALES = Object.keys(WORD_PATTERNS) as Locale[];

const normalizeDetectionSample = (content: string): string =>
  content
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/@\w+/g, " ")
    .replace(/#\w+/g, " ")
    // Custom emoji shortcodes (:pink_blossom:) are not prose.
    .replace(/:([a-z0-9_]+):/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

const globalPatterns = new Map<RegExp, RegExp>();

const countMatches = (sample: string, pattern: RegExp): number => {
  // Non-global RegExp#match returns [fullMatch, ...captureGroups], so
  // `.length` is not a hit count. Always count full matches with `g`.
  let globalPattern = globalPatterns.get(pattern);

  if (!globalPattern) {
    globalPattern = pattern.global
      ? pattern
      : new RegExp(pattern.source, `${pattern.flags}g`);
    globalPatterns.set(pattern, globalPattern);
  }

  return sample.match(globalPattern)?.length ?? 0;
};

let lastTokenSample: string | null = null;
let lastTokens: string[] = [];

const countWords = (sample: string, words: ReadonlySet<string>): number => {
  if (sample !== lastTokenSample) {
    lastTokenSample = sample;
    lastTokens = (sample.match(/[\p{L}\p{N}]+/gu) ?? []).map((token) =>
      token.toLowerCase()
    );
  }

  let hits = 0;

  for (const token of lastTokens) {
    if (words.has(token)) {
      hits += 1;
    }
  }

  return hits;
};

let lastLetterSample: string | null = null;
let lastLetterCount = 0;

const scriptShare = (sample: string, pattern: RegExp): number => {
  if (sample !== lastLetterSample) {
    lastLetterSample = sample;
    lastLetterCount = sample.match(/\p{L}/gu)?.length ?? 0;
  }

  return lastLetterCount ? countMatches(sample, pattern) / lastLetterCount : 0;
};

const dominantScriptLocale = (sample: string): Locale | null => {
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
  // so a 60% share only ever matched heavily accented fragments. The exclusive
  // `đ`/`ơ`/`ư` families identify it far more reliably.
  if (
    scriptShare(sample, VIETNAMESE_DIACRITICS) >= SCRIPT_MAJORITY ||
    (countMatches(sample, LOCALE_SIGNALS.vi as RegExp) >=
      MIN_VIETNAMESE_EXCLUSIVE &&
      countMatches(sample, VIETNAMESE_DIACRITICS) >= MIN_VIETNAMESE_TONES)
  ) {
    return "vi";
  }

  if (scriptShare(sample, CYRILLIC) >= SCRIPT_MAJORITY) {
    if (countMatches(sample, UKRAINIAN_CHARS) >= MIN_UKRAINIAN_CHARS) {
      return "uk";
    }

    // Both languages share the alphabet, so only distinctive vocabulary can
    // separate them. A Russian post will not contain "що" or "будь ласка".
    const ukrainianHits = countWords(sample, UKRAINIAN_WORDS);
    const russianHits = countWords(sample, RUSSIAN_WORDS);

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
 * The margin rule still applies: two languages that both fit stay undecided,
 * and undecided means "translate".
 */
const confidentLocaleFromEvidence = (sample: string): Locale | null => {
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
        countWords(sample, WORD_PATTERNS[locale] as ReadonlySet<string>) +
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

const isLatinAsciiSample = (sample: string): boolean => {
  const letters = sample.replace(/[^\p{L}]/gu, "");

  if (!letters.length) {
    return false;
  }

  // The NUL byte is a range boundary for "the 7-bit range", not a character
  // this pattern ever intends to match; Biome reads the escape as a stray
  // control character.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: range bound
  const asciiLetters = letters.replace(/[^\x00-\x7F]/g, "");

  return asciiLetters.length / letters.length >= 0.9;
};

const hasRomanceLanguageSignal = (sample: string): boolean =>
  countWords(sample, FRENCH_WORDS) >= 2 ||
  countWords(sample, SPANISH_WORDS) >= 2;

/**
 * Bare ASCII used to mean English, which labelled every unaccented Indonesian,
 * Malay or short English post as the reader's own language and skipped it. An
 * English word is now required, and a post with no English in it stays
 * undecided — which costs one call and never hides a translation.
 */
const detectLatinAsciiFallback = (sample: string): Locale | null => {
  if (!isLatinAsciiSample(sample)) {
    return null;
  }

  if (hasRomanceLanguageSignal(sample) || GERMAN_CHARS.test(sample)) {
    return null;
  }

  if (countWords(sample, ENGLISH_WORDS) < 1) {
    return null;
  }

  return "en";
};

const detectByFranc = (sample: string): Locale | null => {
  if (sample.length < FRANC_MIN_CONFIDENT_LENGTH) {
    return null;
  }

  if (!francDetect) {
    ensureFrancLoaded();
    return null;
  }

  const code = francDetect(sample, {
    minLength: FRANC_MIN_SAMPLE_LENGTH,
    only: FRANC_SUPPORTED_CODES
  });

  if (!code || code === "und") {
    return null;
  }

  return FRANC_TO_LOCALE[code] ?? null;
};

/**
 * Detection is a pure function of the text once franc is available, and every
 * feed card asks for it several times per render (translate gate, source
 * caption, Chinese variant check). Remounting a 124-post feed re-ran it ~60 ms.
 * Verdicts are memoised per string; a verdict reached while franc was still
 * loading is not, because the same text may resolve differently afterwards.
 */
const DETECTION_CACHE_LIMIT = 3000;
const detectionCache = new Map<string, Locale | null>();

const rememberDetection = (content: string, locale: Locale | null): void => {
  if (detectionCache.size >= DETECTION_CACHE_LIMIT) {
    const oldest = detectionCache.keys().next().value;

    if (oldest !== undefined) {
      detectionCache.delete(oldest);
    }
  }

  detectionCache.set(content, locale);
};

const detectPostContentLanguageUncached = (
  sample: string
): { locale: Locale | null; stable: boolean } => {
  if (!sample) {
    return { locale: null, stable: true };
  }

  const scriptMatch = dominantScriptLocale(sample);

  if (scriptMatch) {
    return { locale: scriptMatch, stable: true };
  }

  const wordMatch = confidentLocaleFromEvidence(sample);

  if (wordMatch) {
    return { locale: wordMatch, stable: true };
  }

  // Read before detectByFranc, which may only start the lazy load.
  const francReady =
    francDetect !== null || sample.length < FRANC_MIN_CONFIDENT_LENGTH;
  const francMatch = detectByFranc(sample);

  if (francMatch) {
    return { locale: francMatch, stable: true };
  }

  return { locale: detectLatinAsciiFallback(sample), stable: francReady };
};

export const detectPostContentLanguage = (content: string): Locale | null => {
  const cached = detectionCache.get(content);

  if (cached !== undefined) {
    return cached;
  }

  const { locale, stable } = detectPostContentLanguageUncached(
    normalizeDetectionSample(content)
  );

  if (stable) {
    rememberDetection(content, locale);
  }

  return locale;
};

/**
 * A letter count is a bad length proxy for scripts that write a sentence in a
 * few characters: "关关难过关关过" is a complete line in seven Han characters,
 * so the eight-letter rule rejected it before the server ever saw it.
 */
const MIN_LATIN_LETTERS = 8;
const MIN_CJK_LETTERS = 3;
const CJK_SAMPLE = /[\u3040-\u30ff\u4e00-\u9fff\u0b80-\u0bff]/;

const computeHasTranslatableText = (content: string): boolean => {
  const sample = normalizeDetectionSample(content);

  if (!sample) {
    return false;
  }

  // Slang-only posts ("gm", "LFG DYOR NFA") are readable as written; the
  // model can only return them unchanged or mistranslate the greeting.
  if (isGreetingSlangContent(sample) || isCommonPhraseContent(sample)) {
    return false;
  }

  const letterCount = sample.match(/\p{L}/gu)?.length ?? 0;
  // Too short to be meaningful prose (also covers "hi", "ok", "hello").
  const minLetters = CJK_SAMPLE.test(sample)
    ? MIN_CJK_LETTERS
    : MIN_LATIN_LETTERS;

  if (letterCount < minLetters) {
    return false;
  }

  const tokens = sample.split(/\s+/).filter(Boolean);
  const hostCandidateTokens = tokens.filter((token) =>
    /[\p{L}\p{N}]/u.test(token)
  );
  const isHostList =
    hostCandidateTokens.length > 0 &&
    hostCandidateTokens.every((token) =>
      /^[\w.-]+\.[a-z]{2,}(?:\/[^\s]*)?$/i.test(
        token.replace(/^[(["'`]+|[),.;:!?\]"'`]+$/g, "")
      )
    );

  if (isHostList) {
    return false;
  }

  return true;
};

/** The verdict depends on the text alone, and every post re-asks on each render. */
const TRANSLATABLE_CACHE_LIMIT = 500;
const translatableCache = new Map<string, boolean>();

export const hasTranslatableText = (content: string): boolean => {
  const cached = translatableCache.get(content);

  if (cached !== undefined) {
    return cached;
  }

  const result = computeHasTranslatableText(content);

  if (translatableCache.size >= TRANSLATABLE_CACHE_LIMIT) {
    translatableCache.clear();
  }

  translatableCache.set(content, result);

  return result;
};

const isClearlyInLocale = (content: string, targetLocale: Locale): boolean => {
  const sample = normalizeDetectionSample(content);

  if (!sample) {
    return false;
  }

  return detectPostContentLanguage(sample) === targetLocale;
};

/**
 * A `zh` post written in Traditional characters is Chinese, but it is not what
 * a Simplified reader asked for. The gate sees Han script and stops, which is
 * how Traditional posts were served unchanged to `zh` readers; the server
 * converts them with the character map, so the client only has to ask.
 */
const needsChineseVariantConversion = (
  content: string,
  targetLocale: Locale
): boolean =>
  targetLocale === "zh" &&
  detectPostContentLanguage(normalizeDetectionSample(content)) === "zh" &&
  isTraditionalChinese(content);

export const shouldTranslatePostContent = (
  content: string,
  targetLocale: Locale
): boolean => {
  const trimmed = content.trim();

  if (!trimmed || !hasTranslatableText(trimmed)) {
    return false;
  }

  return (
    !isClearlyInLocale(trimmed, targetLocale) ||
    needsChineseVariantConversion(trimmed, targetLocale)
  );
};

export const isSameAsOriginalContent = (
  translated: string,
  original: string
): boolean => translated.trim() === original.trim();
