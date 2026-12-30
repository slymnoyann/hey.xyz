/**
 * Deterministic checks for one translated post. Each one answers a question a
 * reader would notice without knowing either language: did a link, handle or
 * ticker change, did the list lose a line, is the text still in the source
 * language. They catch breakage; the optional judge in `run.ts` scores how
 * good the prose is.
 */
import {
  countRequiredInternalNewlines,
  hasCollapsedListLines,
  hasGluedSentences,
  hasUntranslatedProse,
  unwrapSoftLineBreaks
} from "../../supabase/functions/_shared/translationCore.ts";

export interface CheckInput {
  /** Strings that must appear verbatim (curated per post in posts.json). */
  keep?: string[];
  source: string;
  targetLocale: string;
  translated: string;
}

export interface CheckResult {
  detail?: string;
  name: CheckName;
  pass: boolean;
}

export type CheckName =
  | "collapsedLists"
  | "emoji"
  | "gluedSentences"
  | "hashtags"
  | "keep"
  | "lines"
  | "listItems"
  | "markdown"
  | "mentions"
  | "numbers"
  | "targetScript"
  | "tickers"
  | "untranslated"
  | "urls";

const URL_REGEX = /https?:\/\/[^\s<>)\]"']+/g;
const MENTION_REGEX = /(?<![\w/])@[A-Za-z0-9_](?:[\w.-]*\/)?[\w.-]*\w/g;
const TICKER_REGEX = /(?<![\w$])\$[A-Za-z][A-Za-z0-9]{1,9}\b/g;
const HASHTAG_REGEX = /(?<![\w&#/])#[\p{L}\p{N}_]+/gu;
const EMOJI_REGEX = /\p{Extended_Pictographic}/gu;
const LIST_LINE_REGEX =
  /^\s*(?:[-*•▪◦]|\d+[.)、]|✅|✔\uFE0F?|🔹|🔸|👉|➡\uFE0F?)\s*/u;

const collect = (text: string, regex: RegExp): string[] =>
  [...text.matchAll(regex)].map((match) => match[0]);

const countBy = (values: string[]): Map<string, number> => {
  const counts = new Map<string, number>();

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return counts;
};

/** Source tokens missing from the output, counting repeats. */
const missingTokens = (source: string[], translated: string[]): string[] => {
  const have = countBy(translated);
  const missing: string[] = [];

  for (const [token, count] of countBy(source)) {
    const found = have.get(token) ?? 0;

    if (found < count) {
      missing.push(count > 1 ? `${token}×${count - found}` : token);
    }
  }

  return missing;
};

const tokenCheck = (
  name: CheckName,
  regex: RegExp,
  { source, translated }: CheckInput
): CheckResult => {
  const missing = missingTokens(
    collect(source, regex),
    collect(translated, regex)
  );

  return missing.length
    ? { detail: `missing ${missing.slice(0, 5).join(", ")}`, name, pass: false }
    : { name, pass: true };
};

/**
 * Digit runs with separators removed, so `2,066.80` → `2.066,80` (German) still
 * counts as the same number. URLs are dropped first (their digits are covered
 * by the url check), and so are clock times, which a translation localises.
 */
const digitRuns = (text: string): string[] =>
  collect(
    text
      .replace(URL_REGEX, " ")
      // An "13h" hour is localised, not copied: "13h" → "1 PM" is correct.
      // "12:00" stays: its hour still matches a source "pukul 12".
      .replace(/\b\d{1,2}h\b/g, " ")
      .replace(/(\d)[.,\s {2}'’](?=\d)/g, "$1"),
    /\d+/g
  ).filter((run) => run.length >= 2);

const nonEmptyLines = (text: string): string[] =>
  text.split("\n").filter((line) => line.trim());

const SCRIPT_BY_LOCALE: Record<string, RegExp> = {
  ja: /[぀-ヿ]/gu,
  ru: /[Ѐ-ӿ]/gu,
  ta: /[஀-௿]/gu,
  uk: /[Ѐ-ӿ]/gu,
  zh: /[一-鿿]/gu
};

const LETTER_REGEX = /\p{L}/gu;
const LATIN_REGEX = /\p{Script=Latin}/gu;

/**
 * Share of letters in the script the reader expects. Tickers, handles and
 * links stay Latin in every language, so they are removed before counting.
 */
const targetScriptShare = (text: string, locale: string): number => {
  const prose = text
    .replace(URL_REGEX, " ")
    .replace(MENTION_REGEX, " ")
    .replace(TICKER_REGEX, " ")
    .replace(HASHTAG_REGEX, " ");
  const letters = collect(prose, LETTER_REGEX).length;

  if (!letters) {
    return 1;
  }

  const script = SCRIPT_BY_LOCALE[locale];
  // Japanese prose is kana plus kanji; kanji alone is Chinese.
  const expected = script
    ? collect(prose, script).length +
      (locale === "ja" ? collect(prose, SCRIPT_BY_LOCALE.zh).length : 0)
    : collect(prose, LATIN_REGEX).length;

  return expected / letters;
};

/** Below this, the post reads as not translated into the target script. */
export const MIN_TARGET_SCRIPT_SHARE = 0.6;

export const runChecks = (input: CheckInput): CheckResult[] => {
  const { keep = [], source, targetLocale, translated } = input;
  const results: CheckResult[] = [
    tokenCheck("urls", URL_REGEX, input),
    tokenCheck("mentions", MENTION_REGEX, input),
    tokenCheck("tickers", TICKER_REGEX, input),
    tokenCheck("hashtags", HASHTAG_REGEX, input),
    tokenCheck("emoji", EMOJI_REGEX, input)
  ];

  const numbers = missingTokens(digitRuns(source), digitRuns(translated));
  results.push(
    numbers.length
      ? {
          detail: `missing ${numbers.slice(0, 5).join(", ")}`,
          name: "numbers",
          pass: false
        }
      : { name: "numbers", pass: true }
  );

  const sourceLines = nonEmptyLines(source);
  const translatedLines = nonEmptyLines(translated);
  // The pipeline may join a soft-wrapped sentence; every other line stays.
  const joinable =
    (source.match(/\n/g) ?? []).length -
    countRequiredInternalNewlines(unwrapSoftLineBreaks(source));
  results.push({
    detail: `${sourceLines.length} → ${translatedLines.length}`,
    name: "lines",
    pass:
      translatedLines.length <= sourceLines.length &&
      translatedLines.length >= sourceLines.length - joinable
  });

  const sourceItems = sourceLines.filter((line) => LIST_LINE_REGEX.test(line));
  const translatedItems = translatedLines.filter((line) =>
    LIST_LINE_REGEX.test(line)
  );
  results.push({
    detail: `${sourceItems.length} → ${translatedItems.length}`,
    name: "listItems",
    pass: translatedItems.length >= sourceItems.length
  });

  const bold = (text: string) => collect(text, /\*\*/g).length;
  const links = (text: string) => collect(text, /\]\(/g).length;
  results.push({
    detail: `bold ${bold(source)}→${bold(translated)}, links ${links(source)}→${links(translated)}`,
    name: "markdown",
    pass:
      bold(source) === bold(translated) && links(source) === links(translated)
  });

  const share = targetScriptShare(translated, targetLocale);
  results.push({
    detail: share.toFixed(2),
    name: "targetScript",
    pass: share >= MIN_TARGET_SCRIPT_SHARE
  });

  results.push({
    name: "untranslated",
    pass: !hasUntranslatedProse(translated, source, targetLocale)
  });
  results.push({
    name: "collapsedLists",
    pass: !hasCollapsedListLines(translated, source)
  });
  results.push({
    name: "gluedSentences",
    pass: !hasGluedSentences(translated)
  });

  const lost = keep.filter((term) => !translated.includes(term));
  results.push(
    lost.length
      ? { detail: `missing ${lost.join(", ")}`, name: "keep", pass: false }
      : { name: "keep", pass: true }
  );

  return results;
};
