/**
 * Register (tone) detection for the translation request.
 *
 * Every language here draws a T-V distinction — "you" is `sen`/`siz` in
 * Turkish, `ты`/`вы` in Russian, `du`/`Sie` in German — and the right choice
 * comes from what the post *is*, not from the word "you". An announcement from
 * a project account addresses a crowd; a one-line reply addresses one person.
 * The model cannot tell them apart from a single segment, so the caller labels
 * the job and the prompt turns that label into a rule.
 *
 * Classification is text-only on purpose: the feed fragments do not carry an
 * author's verification badge into the translate call, and adding one would
 * mean a GraphQL change for a hint. List structure, exclamation density and
 * announcement vocabulary separate the two registers reliably enough.
 */
export type TranslationRegister = "announcement" | "casual" | "question";

const ANNOUNCEMENT_SIGNALS = [
  "announcing",
  "announcement",
  "introducing",
  "we are live",
  "now live",
  "is live",
  "launching",
  "we're launching",
  "official",
  "update:",
  "breaking",
  "join us",
  "register",
  "sign up",
  "airdrop",
  "snapshot",
  "whitelist",
  "deadline",
  "eligibility",
  "how to",
  "step by step"
];

const BULLET_LINE_REGEX = /^\s*(?:[-*+•–—‒―−⁃]|\d+[.)])\s+/;

const countExclamations = (value: string): number =>
  (value.match(/!/g) ?? []).length;

const countQuestions = (value: string): number =>
  (value.match(/\?/g) ?? []).length;

const countBulletLines = (value: string): number =>
  value.split("\n").filter((line) => BULLET_LINE_REGEX.test(line)).length;

const hasShoutedRun = (value: string): boolean => {
  const words = value.split(/\s+/).filter((word) => word.length > 2);
  const shouted = words.filter((word) =>
    /^[A-Z]{3,}[^a-z]*$/.test(word.replace(/[^\p{L}\p{N}]/gu, ""))
  );

  return words.length >= 4 && shouted.length / words.length >= 0.3;
};

export const detectTranslationRegister = (
  content: string
): TranslationRegister => {
  const trimmed = content.trim();

  if (!trimmed) {
    return "casual";
  }

  const bulletLines = countBulletLines(trimmed);
  const exclamations = countExclamations(trimmed);
  const lower = trimmed.toLowerCase();

  if (
    bulletLines >= 2 ||
    exclamations >= 2 ||
    hasShoutedRun(trimmed) ||
    ANNOUNCEMENT_SIGNALS.some((signal) => lower.includes(signal))
  ) {
    return "announcement";
  }

  // A single question mark in a short post is a question, not a citation. Long
  // posts use questions rhetorically and read better in the casual register.
  if (countQuestions(trimmed) > 0 && trimmed.length <= 240) {
    return "question";
  }

  return "casual";
};
