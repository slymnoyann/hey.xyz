/**
 * Posts that are nothing but feed slang.
 *
 * "gm", "Happy Halloween", "LFG DYOR NFA" carry no proposition to translate, so
 * sending them to the model buys a billed call that can only return the same
 * words — or, worse, translate "gm" into "Merhaba" and change the meaning of the
 * post. These are matched before the gate reaches the provider, so the cost is
 * zero and the text is rendered exactly as written.
 *
 * A client mirror lives in `src/helpers/translate/commonPhrases.ts`; a contract
 * test asserts both copies agree.
 */
const COMMON_PHRASES: readonly string[] = [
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

/** Slang that can be repeated, reordered or combined without becoming prose. */
const PHRASE_TOKENS: readonly string[] = [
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

export { COMMON_PHRASES, PHRASE_TOKENS };
