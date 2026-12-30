/**
 * Mirrors the server's `isProseLikeContent`.
 *
 * A leaderboard line ("Top 3:\n1. @alice: 50 GHO") carries no prose: every token
 * is a handle, a brand or a number. When the provider echoes the source for such
 * a post that is the correct answer, so it must resolve as "nothing to
 * translate" instead of showing "Translation failed".
 */
const PROSE_MIN_LETTERS = 12;
const PROSE_MIN_WORDS = 3;

/**
 * Scripts that write without spaces between words: Tamil, Kana and Han.
 *
 * `toProseSample` only leaves whitespace where the source had punctuation, so a
 * sentence in one of these scripts collapses into a single token as soon as it
 * is not punctuated ("今天台北市長辯論會兩小時"). The word-count rule then reads a
 * whole paragraph as a leaderboard row, and that verdict is what let a provider
 * echo be cached as "already in your language": the post never translated again
 * and the row sat on the manual "Translate" button. Twelve letters is the prose
 * floor for a spaced word too, so a run that long is prose on its own.
 */
const SPACE_LESS_SCRIPT_PROSE_REGEX = new RegExp(
  `[\\u0b80-\\u0bff\\u3040-\\u30ff\\u4e00-\\u9fff]{${PROSE_MIN_LETTERS},}`,
  "u"
);

const BRAND_TERMS = [
  "Hey User Rewards",
  "Hey Social Payment",
  "Hey Premium",
  "Hey Points",
  "Hey Wallet",
  "Hey on Lens",
  "Lens Protocol",
  "OnchainGM",
  "Base Mainnet",
  "Base Chain",
  "GHO",
  "USDC",
  "USDT",
  "WETH",
  "DEGEN",
  "Lens"
];

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const BRAND_REGEX = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${BRAND_TERMS.map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}])`,
  "gu"
);

const toProseSample = (content: string): string =>
  content
    .replace(/⟦[A-Z]?\d+⟧/g, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    // Mirrors the translation core: a link line is shipped unchanged, so it is
    // not prose that a translation was expected to rewrite.
    .replace(/(?<![\p{L}\p{N}])(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/giu, " ")
    // Mirrors the translation core: `@lens/example` is a single handle, and
    // leaving its last segment behind made a leaderboard read as prose.
    .replace(/[@#$](?:\w+\/)?[\dA-Za-z][\w.]*/gu, " ")
    .replace(/:([a-z0-9_]+):/gi, " ")
    .replace(BRAND_REGEX, " ")
    .replace(/\d[\d.,]*/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export const isProseLikePostContent = (content: string): boolean => {
  const sample = toProseSample(content);

  if (!sample) {
    return false;
  }

  if ((sample.match(/\p{L}/gu)?.length ?? 0) < PROSE_MIN_LETTERS) {
    return false;
  }

  if (SPACE_LESS_SCRIPT_PROSE_REGEX.test(sample)) {
    return true;
  }

  const words = sample.split(/\s+/).filter((word) => /\p{L}/u.test(word));

  return words.length >= PROSE_MIN_WORDS;
};
