import { hanCharacterShare } from "./chineseScript.ts";
import {
  detectConfidentSourceLocale,
  looksLikeTargetLocale
} from "./translationGate.ts";
import { findMissingKeptTerms } from "./translationGlossary.ts";

/**
 * Meaning-preservation checks that cost no model call.
 *
 * Every failure here is repaired once and, if it survives the repair, that
 * segment ships as its source text — so each check has to be confident enough
 * that a false positive is rarer than the error it catches. Thresholds are
 * therefore deliberately wide, and only long prose is checked: a two-word
 * acknowledgement has no ratio, no negation and no register to get wrong.
 */
export type SegmentViolation =
  | "language-mix"
  | "source-residue"
  | "length-ratio"
  | "negation"
  | "number-sign"
  | "punctuation"
  | "script"
  | "term";

export interface SegmentCheckInput {
  original: string;
  targetLocale: string;
  translated: string;
}

/**
 * Expected output length per target language, as a multiple of the source
 * letter-equivalents (`sourceLetterBaseline`). Japanese and Chinese collapse;
 * Tamil and German expand. A value outside the band means the model skipped a
 * clause or invented one — the two failures that read as a translation but are
 * not.
 */
const LENGTH_RATIO_BANDS: Record<string, readonly [number, number]> = {
  de: [0.8, 1.7],
  en: [0.65, 1.45],
  es: [0.8, 1.65],
  fr: [0.8, 1.7],
  id: [0.75, 1.55],
  ja: [0.2, 0.95],
  ms: [0.75, 1.55],
  ru: [0.65, 1.6],
  ta: [0.7, 2.4],
  tr: [0.75, 1.55],
  uk: [0.65, 1.6],
  vi: [0.8, 1.7],
  zh: [0.15, 0.85]
};

/** Below this the ratio says nothing about quality, only about length. */
const MIN_PROSE_LETTERS = 40;

/**
 * The bands are measured on prose long enough for the ratio to mean something.
 * A short post sits just above `MIN_PROSE_LETTERS`, where one clause's worth of
 * difference decides the verdict: Turkish writes "bilen var mı?" for "does
 * anyone know the name of this bird?", so a correct translation of a
 * two-sentence post measured 0.71 against a 0.75 floor. The segment was then
 * "skipped a clause", fell back to its source text, and the post answered
 * "Translation returned the source text" on every attempt — the reader saw
 * "Çeviri başarısız oldu" with no way out. The lower bound therefore relaxes
 * toward `SHORT_SOURCE_LOWER_BOUND` as the source gets shorter, and a collapsed
 * translation (a single short sentence for a whole post) is still far outside
 * the relaxed bound.
 */
const CONFIDENT_RATIO_SOURCE_LETTERS = 160;
const SHORT_SOURCE_LOWER_BOUND = 0.55;
/**
 * Compact English technical sentences ("vendor-supplied indicators and run
 * forensic triage, not just the built-in checker") expand past 1.55x in
 * agglutinative languages like Turkish even when every word is faithful.
 * Relax the upper bound on short sources symmetrically with the lower bound
 * until `CONFIDENT_RATIO_SOURCE_LETTERS`, where the ratio stabilizes.
 */
const SHORT_SOURCE_UPPER_BONUS = 0.3;

/**
 * The band for this source, with both bounds widened while the ratio is
 * still a noisy estimate of how much prose the translation covers.
 */
const getLengthBand = (
  targetLocale: string,
  baseline: number
): readonly [number, number] | null => {
  const band = LENGTH_RATIO_BANDS[targetLocale];

  if (!band) {
    return null;
  }

  // A band already looser than the floor (Japanese, Chinese) keeps its own
  // bound: relaxing it would tighten the check instead.
  const shortSourceLowerBound = Math.min(SHORT_SOURCE_LOWER_BOUND, band[0]);
  const confidence = Math.min(
    Math.max(
      (baseline - MIN_PROSE_LETTERS) /
        (CONFIDENT_RATIO_SOURCE_LETTERS - MIN_PROSE_LETTERS),
      0
    ),
    1
  );
  const lowerBound =
    band[0] - (band[0] - shortSourceLowerBound) * (1 - confidence);
  const upperBound = band[1] + SHORT_SOURCE_UPPER_BONUS * (1 - confidence);

  return [lowerBound, upperBound];
};

const LETTER_REGEX = /\p{L}/gu;
const LETTER_OR_MARK_REGEX = /[\p{L}\p{M}]/gu;
/** Extra length a fully Cyrillic source allows above a target's ceiling. */
const CYRILLIC_SOURCE_CEILING_BONUS = 0.25;
const CYRILLIC_REGEX = /[\u0400-\u04ff]/gu;
const TAMIL_REGEX = /[\u0b80-\u0bff]/gu;
const KANA_REGEX = /[\u3040-\u30ff]/gu;
const LATIN_REGEX = /[A-Za-z\u00c0-\u024f]/gu;
const RUSSIAN_ONLY_LETTERS = /[ыэъ]/i;
const UKRAINIAN_ONLY_LETTERS = /[іїєґ]/i;

/**
 * Han and Kana write a word in one or two characters, so a letter count is not
 * comparable across scripts: a 44-character Chinese paragraph becomes roughly
 * 130 letters of Turkish. The bands are measured on a Latin source, so every
 * dense-script paragraph past the prose floor was read as "skipped or invented",
 * the segment shipped as its source text, and the post could never translate —
 * the server answered `Translation came back partly untranslated` on each try.
 *
 * One Han character carries about what three Latin letters spell out. The share
 * is blended so a mixed post (Chinese body, `YouBike` and `NVIDIA` brands) keeps
 * a baseline that matches its letters. Tamil stays out: its letters are syllabic
 * and already count close to one-to-one.
 */
const HAN_REGEX = /[\u4e00-\u9fff]/gu;
const HAN_LETTER_WEIGHT = 3;
/**
 * Kana is a syllabary: one character is one syllable, about two Latin letters,
 * not a word. Weighting it like Han read a kana-heavy Japanese post as 1.5x
 * longer than it is, and a correct Turkish translation measured 0.66 against a
 * 0.75 floor. At 2 the accepted Japanese translations in the eval set sit near
 * 1.0 instead of the bottom of the band.
 */
const KANA_LETTER_WEIGHT = 2;

const countMatches = (value: string, pattern: RegExp): number =>
  value.match(pattern)?.length ?? 0;

const countLetters = (value: string): number =>
  countMatches(value, LETTER_REGEX);

/** Drops the tokens and links that never reach the provider as prose. */
const proseText = (value: string): string =>
  value
    .replace(/⟦[A-Z]\d+(?:\|[^⟧]*)?⟧/g, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/[@#$]\w+/g, " ");

/** Letters only: placeholders, punctuation and spacing carry no meaning. */
const proseLetters = (value: string): number => countLetters(proseText(value));

/**
 * Source letters expressed in Latin-letter equivalents, so the bands compare
 * like with like whatever script the post is written in.
 */
const sourceLetterBaseline = (original: string): number => {
  const prose = proseText(original);
  const sourceLetters = countLetters(prose);

  if (!sourceLetters) {
    return 0;
  }

  const han = countMatches(prose, HAN_REGEX);
  const kana = countMatches(prose, KANA_REGEX);

  return (
    sourceLetters +
    han * (HAN_LETTER_WEIGHT - 1) +
    kana * (KANA_LETTER_WEIGHT - 1)
  );
};

const isLengthPlausible = (
  original: string,
  translated: string,
  targetLocale: string
): boolean => {
  if (proseLetters(original) < MIN_PROSE_LETTERS) {
    return true;
  }

  const baseline = sourceLetterBaseline(original);

  if (!baseline) {
    return true;
  }

  const band = getLengthBand(targetLocale, baseline);

  if (!band) {
    return true;
  }

  // Tamil writes its vowels as combining signs (ா ி ு…), which are `\p{M}`,
  // not `\p{L}`: a letter-only count read every Tamil translation at about
  // 0.6 of its real length and rejected correct lists as "skipped a clause".
  const translatedLetters =
    targetLocale === "ta"
      ? countMatches(proseText(translated), LETTER_OR_MARK_REGEX)
      : proseLetters(translated);
  const ratio = translatedLetters / baseline;

  // Russian and Ukrainian drop articles and the present-tense "to be", so the
  // same sentence comes back longer in a language that writes them: a
  // Ukrainian poem ("Усмішка твоя — єдина") measured 1.47 against English's
  // 1.45 ceiling. The ceiling rises with the source's Cyrillic share.
  const sourceProse = proseText(original);
  const cyrillicShare =
    targetLocale === "ru" || targetLocale === "uk"
      ? 0
      : countMatches(sourceProse, CYRILLIC_REGEX) /
        Math.max(countLetters(sourceProse), 1);
  const upperBound = band[1] + CYRILLIC_SOURCE_CEILING_BONUS * cyrillicShare;

  return ratio >= band[0] && ratio <= upperBound;
};

/**
 * A question stays a question. The emphasis of an exclamation may soften by one
 * mark ("!!!" → "!!") but the sentence type may not change, and the model may
 * not answer the question it was asked to translate.
 *
 * A statement may become a question, though. A request phrased as a statement
 * ("Can someone help me with link to track @hey revenue please.") is a question
 * in most target languages ("… bir bağlantı var mı?"), and demanding the exact
 * same count rejected every correct translation of it — the segment then fell
 * back to its source text, which is how a post ended up half translated under a
 * "translated from English" label. Only a *lost* question is a failure.
 */
const QUESTION_MARKS = /[?？]/g;
const EXCLAMATION_MARKS = /[!！]/g;

const keepsPunctuationShape = (
  original: string,
  translated: string
): boolean => {
  // Chinese and Japanese write full-width marks; counting only "?" read every
  // "？" as a lost question and rejected the translation.
  const questions = countMatches(original, QUESTION_MARKS);

  if (countMatches(translated, QUESTION_MARKS) < questions) {
    return false;
  }

  const exclamations = countMatches(original, EXCLAMATION_MARKS);

  if (exclamations === 0) {
    return true;
  }

  const translatedExclamations = countMatches(translated, EXCLAMATION_MARKS);

  return (
    translatedExclamations >= exclamations - 1 &&
    translatedExclamations <= exclamations + 1
  );
};

/**
 * The output has to be written in the alphabet the reader uses. A Chinese post
 * that comes back with kana, or a Tamil post that comes back in Latin script,
 * was translated into the wrong language — the failure mode a reader notices
 * first and a length check cannot see.
 */
const usesExpectedScript = (output: string, targetLocale: string): boolean => {
  // Placeholders, handles, tickers and links stay Latin in every language. A
  // segment such as "Featuring @lens/keonehd, @lens/suji_yan and @KimmoOrb"
  // is mostly handles, so counting them read a correct Russian line as
  // "not Cyrillic" and shipped it in English.
  const translated = proseText(output);
  const letters = countLetters(translated);

  if (letters < 8) {
    return true;
  }

  if (targetLocale === "ja") {
    return countMatches(translated, KANA_REGEX) > 0;
  }

  if (targetLocale === "zh") {
    return hanCharacterShare(translated) >= 0.4;
  }

  if (targetLocale === "ta") {
    return countMatches(translated, TAMIL_REGEX) / letters >= 0.3;
  }

  if (targetLocale === "ru" || targetLocale === "uk") {
    if (countMatches(translated, CYRILLIC_REGEX) / letters < 0.5) {
      return false;
    }

    // A Russian output using `і`/`ї`/`є`/`ґ` is Ukrainian, and a Ukrainian
    // output using `ы`/`э`/`ъ` is Russian. Both read as a foreign-language post
    // to the reader who asked for the opposite.
    return targetLocale === "uk"
      ? !RUSSIAN_ONLY_LETTERS.test(translated)
      : !UKRAINIAN_ONLY_LETTERS.test(translated);
  }

  return countMatches(translated, LATIN_REGEX) / letters >= 0.5;
};

const ENGLISH_NEGATION =
  /\b(?:not|never|nothing|nobody|none|neither|nor|without|nowhere|cannot|can't|won't|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|shouldn't|wouldn't|couldn't|hasn't|haven't|hadn't)\b/i;

/**
 * Whole-word match for any script. `\b` only knows ASCII letters even with the
 * `u` flag, so `\bне\b` never matched Cyrillic: every Russian or Ukrainian
 * translation of a sentence with "not" in it read as a lost negation, failed
 * its repair the same way, and shipped as English. Turkish `hiç` and
 * Vietnamese `đừng` failed the same way at their non-ASCII edge.
 */
const words = (...list: string[]): RegExp =>
  new RegExp(
    `(?<![\\p{L}\\p{N}_])(?:${list.join("|")})(?![\\p{L}\\p{N}_])`,
    "iu"
  );

/**
 * Negation markers per language. The list over-matches on purpose: a marker the
 * validator finds but the reader cannot is harmless, while a missing one means
 * the translation says the opposite of the post.
 */
const NEGATION_MARKERS: Record<string, RegExp> = {
  de: words(
    "nicht",
    "kein\\p{L}*",
    "nie",
    "niemals",
    "nichts",
    "ohne",
    "niemand"
  ),
  en: /(?<![\p{L}\p{N}_])(?:no|not|never|nothing|nobody|none|neither|nor|without|nowhere|cannot|lack\p{L}*|avoid\p{L}*|hardly|seldom|\p{L}+n['’]t)(?![\p{L}\p{N}_])/iu,
  es: words(
    "no",
    "nunca",
    "jamás",
    "nada",
    "nadie",
    "sin",
    "ningún",
    "ninguna",
    "tampoco"
  ),
  // French elides "ne" before a vowel ("n'est", "n’a"), so "n'" has no word
  // boundary after it.
  fr: /(?<![\p{L}\p{N}_])(?:n['’]|(?:ne|pas|jamais|rien|personne|sans|aucun\p{L}*)(?![\p{L}\p{N}_]))/iu,
  id: words(
    "tidak",
    "tak",
    "bukan",
    "jangan",
    "belum",
    "tanpa",
    "nggak",
    "gak"
  ),
  // なし / 無し / せず / ずに carry "without": "contract verification なし"
  // is the natural rendering of "without contract verification".
  ja: /(?:ない|ません|なかっ|なく|ず|無い|ありません|ませんでした|なし|無し|せず)/u,
  ms: words("tidak", "tak", "bukan", "jangan", "belum", "tanpa"),
  ru: words("не", "нет", "никогда", "ничего", "никто", "без", "ни"),
  // -ாது is the negative verb ending (போதாது "is not enough", முடியாது "cannot");
  // அல்ல is "is not"; after a word it fuses into -மல்ல (மட்டுமல்ல "not only").
  ta: /(?:இல்லை|இல்ல|மாட்ட|வேண்டாம்|அற்ற|இல்லாத|ாது|அல்ல|மல்ல)/u,
  // Turkish negates with suffixes, and inflects the negative words too:
  // "değildir", "kimsenin", "hiçbir". Whole-word matches on the bare stems
  // missed those, and the suffix list missed the future and optative negatives
  // (-meyecek / güvenemeyeceği "cannot trust", -mesin "let it not") as well as
  // 2nd-person singular imperative negatives (-ma / -me: "yetinme", "kalma").
  // -sız/-siz and -madan carry "without"; "yerine" renders "X, not Y".
  tr: new RegExp(
    `${words("değil\\p{L}*", "yok\\p{L}*", "asla", "hiç\\p{L}*", "kimse\\p{L}*", "olmaz", "olmuyor", "sakın", "yerine", "dışında", "haricinde", "ötesinde", "ötesine", "yetinme", "kalma", "güvenme", "kullanma", "bırakma", "unutma", "imzalama", "yapma", "etme", "verme").source}|(?:m[ae]d[ıiuü]|m[ae]z|m[ıiuü]y[oö]r|m[ae]m[ıi]ş|m[ae]y|m[ae]s[ıiuü]n|m[ae]d[ae]n|m[ae]m[ae]l[ıi]|s[ıiuü]z)`,
    "iu"
  ),
  uk: words("не", "немає", "ніколи", "нічого", "ніхто", "без", "ні"),
  vi: words("không", "chẳng", "chưa", "đừng"),
  zh: /(?:不|没|別|别|無|无|未)/u
};

/**
 * High-precision source-side negation markers so flipped polarity is caught in
 * both directions (e.g. TR -> EN, ES -> EN, RU -> EN, ZH -> TR), not only
 * English -> X. Deliberately stricter than `NEGATION_MARKERS` to avoid false
 * positives on positive inflections (such as Turkish `-maya`/`-meye`).
 */
const SOURCE_NEGATION_MARKERS: Record<string, RegExp> = {
  de: words(
    "nicht",
    "nie",
    "niemals",
    "nichts",
    "niemand",
    "kein",
    "keine",
    "keinen",
    "keiner",
    "keinem",
    "keines"
  ),
  en: ENGLISH_NEGATION,
  es: words(
    "no",
    "nunca",
    "jamás",
    "nada",
    "nadie",
    "ningún",
    "ninguna",
    "tampoco"
  ),
  fr: /(?<![\p{L}\p{N}_])(?:n['’]|(?:ne|jamais|rien|personne|aucun|aucune)(?![\p{L}\p{N}_]))/iu,
  id: words("tidak", "bukan", "jangan", "belum"),
  ja: /(?:ません|ませんでした|ないです|じゃない|ではない|ありません|できない|しない|しないで)/u,
  ms: words("tidak", "bukan", "jangan", "belum"),
  ru: words("не", "нет", "никогда", "ничего", "никто"),
  ta: /(?:இல்லை|வேண்டாம்|முடியாது|கூடாது|மாட்டேன்|மாட்டோம்)/u,
  tr: words(
    "değil\\p{L}*",
    "asla",
    "hiçbir\\p{L}*",
    "kimse\\p{L}*",
    "olmaz",
    "olmuyor",
    "yapma",
    "yapmayın",
    "etme",
    "etmeyin",
    "sakın"
  ),
  uk: words("не", "немає", "ніколи", "нічого", "ніхто"),
  vi: words("không", "chẳng", "chưa", "đừng"),
  // Exclude Chinese A-not-A question forms (会不会 / 能不能 / 是不是 / 有没有),
  // which translate as "whether ..." rather than a negation.
  zh: /(?:不要|(?<!能)不能|(?<!是)不是|(?<!有)没有|(?<!有)沒有|(?<!会)不会|(?<!會)不會|别|別|从未|從未|并非|並非)/u
};

const hasSourceNegation = (original: string): boolean => {
  if (ENGLISH_NEGATION.test(original)) {
    return true;
  }

  const sourceLocale = detectConfidentSourceLocale(original);

  if (!sourceLocale || sourceLocale === "en") {
    return false;
  }

  const marker = SOURCE_NEGATION_MARKERS[sourceLocale];

  return marker ? marker.test(original) : false;
};

const keepsNegation = (
  original: string,
  translated: string,
  locale: string
): boolean => {
  if (!hasSourceNegation(original)) {
    return true;
  }

  const marker = NEGATION_MARKERS[locale];

  if (!marker) {
    return true;
  }

  if (sourceLetterBaseline(original) < MIN_PROSE_LETTERS) {
    return true;
  }

  return marker.test(translated);
};

const SIGNED_PERCENT_REGEX =
  /(?:^|[^\p{L}\p{N}])([+-])\s*(?:%\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*%)/gu;

const normalizePercentDigits = (value: string): string =>
  value.replace(",", ".");

/**
 * Catches catastrophic financial sign flips (`-12.5%` -> `+12.5%`) or mangled
 * percentage magnitudes while allowing natural locale formatting (`-12.5%` ->
 * `%12,5 düştü` in Turkish or `12,5 %` in French).
 */
const keepsSignedPercentages = (
  original: string,
  translated: string
): boolean => {
  const sourceSigned: Array<{ digits: string; sign: "+" | "-" }> = [];

  for (const match of original.matchAll(SIGNED_PERCENT_REGEX)) {
    const sign = match[1] as "+" | "-";
    const rawDigits = match[2] ?? match[3];

    if (rawDigits) {
      sourceSigned.push({
        digits: normalizePercentDigits(rawDigits),
        sign
      });
    }
  }

  if (!sourceSigned.length) {
    return true;
  }

  const translatedNormalized = translated.replace(/,/g, ".");
  const translatedSigned = new Map<string, Set<"+" | "-">>();

  for (const match of translated.matchAll(SIGNED_PERCENT_REGEX)) {
    const sign = match[1] as "+" | "-";
    const rawDigits = match[2] ?? match[3];

    if (!rawDigits) {
      continue;
    }

    const digits = normalizePercentDigits(rawDigits);
    let signs = translatedSigned.get(digits);

    if (!signs) {
      signs = new Set();
      translatedSigned.set(digits, signs);
    }

    signs.add(sign);
  }

  for (const { digits, sign } of sourceSigned) {
    const escapedDigits = digits.replace(/\./g, "\\.");
    const magnitudeRegex = new RegExp(`(?<!\\d)${escapedDigits}(?!\\d)`);

    if (!magnitudeRegex.test(translatedNormalized)) {
      return false;
    }

    const oppositeSign: "+" | "-" = sign === "-" ? "+" : "-";
    const signsForDigits = translatedSigned.get(digits);

    if (signsForDigits?.has(oppositeSign) && !signsForDigits.has(sign)) {
      return false;
    }
  }

  return true;
};

/**
 * Indonesian and Malay are close enough that the model drifts between them, and
 * a Malaysian reader notices immediately. Only markers exclusive to the other
 * language are listed: shared vocabulary ("bisa", "sudah", "mereka") would fail
 * correct translations.
 */
const FOREIGN_VARIANT_MARKERS: Partial<Record<string, RegExp>> = {
  id: /\b(?:korang|kerana|sahaja|ialah)\b/iu,
  ms: /\b(?:karena|gimana|banget|aja|udah|nggak|kamu)\b/iu
};

const staysInRequestedVariant = (
  translated: string,
  targetLocale: string
): boolean => {
  const marker = FOREIGN_VARIANT_MARKERS[targetLocale];

  return marker ? !marker.test(translated) : true;
};

/**
 * Share of the source's words that come back unchanged.
 *
 * An exact echo is caught elsewhere, and a different script is caught by
 * `usesExpectedScript`; a translation that keeps half the source in the same
 * alphabet passed both. "GM latinogang hoy toco en @lens/decentraland di
 * stage…" reached a Malay reader as a translation. Capitalised words (names,
 * brands, tickers spelled out) and tokens are not counted, and pairs that share
 * vocabulary by nature (Indonesian/Malay, Russian/Ukrainian) are not checked.
 */
const RESIDUE_MIN_WORDS = 8;
const RESIDUE_MAX_SHARE = 0.6;
const NON_LATIN_TARGETS = new Set(["ja", "ru", "ta", "uk", "zh"]);
const LATIN_WORD = /^[a-z\u00c0-\u024f\u1e00-\u1eff'’-]+$/u;
/** Function words that mark a source as Indonesian or Malay. */
const ID_MS_SOURCE = /\b(?:yang|dan|tidak|ini|itu|dengan|untuk)\b/iu;

const residueWords = (value: string): string[] =>
  (proseText(value).match(/\p{L}[\p{L}\p{M}'’-]*/gu) ?? [])
    .filter((word) => word.length >= 2 && !/^\p{Lu}/u.test(word))
    .map((word) => word.toLowerCase());

const keepsTooMuchSource = (
  original: string,
  translated: string,
  targetLocale: string
): boolean => {
  // Different scripts are `usesExpectedScript`'s job, and Cyrillic pairs are
  // always Russian/Ukrainian, which share vocabulary by nature.
  if (NON_LATIN_TARGETS.has(targetLocale)) {
    return false;
  }

  const sourceWords = residueWords(original);

  if (
    sourceWords.length < RESIDUE_MIN_WORDS ||
    !sourceWords.every((word) => LATIN_WORD.test(word))
  ) {
    return false;
  }

  // A block already in the reader's language is right to stay as written.
  if (looksLikeTargetLocale(original, targetLocale)) {
    return false;
  }

  // Indonesian and Malay share most of their words.
  if (
    (targetLocale === "id" || targetLocale === "ms") &&
    ID_MS_SOURCE.test(original)
  ) {
    return false;
  }

  const available = new Map<string, number>();

  for (const word of residueWords(translated)) {
    available.set(word, (available.get(word) ?? 0) + 1);
  }

  let kept = 0;

  for (const word of sourceWords) {
    const count = available.get(word) ?? 0;

    if (count) {
      kept += 1;
      available.set(word, count - 1);
    }
  }

  return kept / sourceWords.length > RESIDUE_MAX_SHARE;
};

export const findSegmentViolations = ({
  original,
  targetLocale,
  translated
}: SegmentCheckInput): SegmentViolation[] => {
  const violations: SegmentViolation[] = [];

  if (!isLengthPlausible(original, translated, targetLocale)) {
    violations.push("length-ratio");
  }

  if (!keepsPunctuationShape(original, translated)) {
    violations.push("punctuation");
  }

  if (!usesExpectedScript(translated, targetLocale)) {
    violations.push("script");
  }

  if (!keepsNegation(original, translated, targetLocale)) {
    violations.push("negation");
  }

  if (!keepsSignedPercentages(original, translated)) {
    violations.push("number-sign");
  }

  if (!staysInRequestedVariant(translated, targetLocale)) {
    violations.push("language-mix");
  }

  if (keepsTooMuchSource(original, translated, targetLocale)) {
    violations.push("source-residue");
  }

  if (findMissingKeptTerms(original, translated, targetLocale).length) {
    violations.push("term");
  }

  return violations;
};

export {
  keepsSignedPercentages,
  keepsTooMuchSource,
  keepsNegation,
  keepsPunctuationShape,
  isLengthPlausible,
  usesExpectedScript
};
