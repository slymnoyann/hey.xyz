/**
 * Mirrors `isLabelList` in the translation core.
 *
 * A bullet list of brand names ships as written: the correct translation of
 * "• Salesforce $CRM" is "• Salesforce $CRM", so a provider that copies the list
 * produced the right output. Reading that copy as untranslated prose refused the
 * whole post and hid the paragraphs that had translated fine.
 */
const LABEL_LIST_LINE_REGEX = /^\s*(?:[•▪◦‣⁃·*+-]|\d{1,2}[.)])\s+\S/u;

const LABEL_LIST_CONNECTORS = new Set([
  "&",
  "and",
  "da",
  "das",
  "de",
  "del",
  "der",
  "di",
  "dos",
  "du",
  "e",
  "for",
  "la",
  "le",
  "of",
  "the",
  "van",
  "von",
  "y"
]);

const LABEL_LIST_MAX_WORDS = 6;
const CAPITALIZED_WORD_REGEX = /^\p{Lu}/u;

/** Mirrors the core's `toProseSample`: keeps only the words worth translating. */
const toWordList = (line: string): string[] =>
  line
    .replace(/⟦[A-Z]?\d+⟧/g, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/(?<![\p{L}\p{N}])(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/giu, " ")
    .replace(/[@#$](?:\w+\/)?[\dA-Za-z][\w.]*/gu, " ")
    .replace(/:([a-z0-9_]+):/gi, " ")
    .replace(
      /(?<![\p{L}\p{N}])(?:GHO|USDC|USDT|WETH|ETH|HP)(?![\p{L}\p{N}])/gu,
      " "
    )
    .replace(/\d[\d.,]*/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ")
    .filter((word) => /\p{L}/u.test(word));

export const isLabelList = (value: string): boolean => {
  const lines = value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return false;
  }

  return lines.every((line) => {
    if (!LABEL_LIST_LINE_REGEX.test(line)) {
      return false;
    }

    const words = toWordList(line);

    if (!words.length || words.length > LABEL_LIST_MAX_WORDS) {
      return false;
    }

    return words.every(
      (word) =>
        CAPITALIZED_WORD_REGEX.test(word) ||
        LABEL_LIST_CONNECTORS.has(word.toLowerCase())
    );
  });
};
