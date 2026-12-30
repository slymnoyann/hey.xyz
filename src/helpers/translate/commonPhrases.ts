/**
 * Client mirror of `supabase/functions/_shared/commonPhrases.ts`.
 *
 * Kept as a copy rather than an import so the feed bundle never reaches outside
 * `src/`; `translationContract.test.ts` asserts the two lists agree. Slang-only
 * posts are readable as they stand, so the translate row stays hidden and no
 * request is made.
 */
export const COMMON_PHRASES: readonly string[] = [
  "gm",
  "gm fam",
  "gm frens",
  "gm gm",
  "gm ser",
  "gn",
  "gn gn",
  "good morning",
  "good night",
  "happy halloween",
  "happy holidays",
  "happy new year",
  "merry christmas",
  "lfg",
  "wagmi",
  "ngmi",
  "hodl",
  "dyor",
  "nfa",
  "fud",
  "ser",
  "fren",
  "frens",
  "degen",
  "based",
  "to the moon",
  "wen",
  "wen moon"
];

export const PHRASE_TOKENS: readonly string[] = [
  "ape",
  "based",
  "degen",
  "dyor",
  "fren",
  "frens",
  "fud",
  "gm",
  "gn",
  "hodl",
  "lfg",
  "moon",
  "nfa",
  "ngmi",
  "ser",
  "wagmi",
  "wen"
];

const MAX_PHRASE_TOKENS = 5;

const PHRASE_SET = new Set(COMMON_PHRASES);
const TOKEN_SET = new Set(PHRASE_TOKENS);

const normalizePhraseSample = (content: string): string =>
  content
    .replace(/\p{Extended_Pictographic}/gu, " ")
    .replace(/[^\p{L}\s]/gu, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");

export const isCommonPhraseContent = (content: string): boolean => {
  const sample = normalizePhraseSample(content);

  if (!sample) {
    return false;
  }

  if (PHRASE_SET.has(sample)) {
    return true;
  }

  const tokens = sample.split(" ");
  const isSlangRun =
    tokens.length <= MAX_PHRASE_TOKENS &&
    tokens.every((token) => TOKEN_SET.has(token));

  return isSlangRun;
};
