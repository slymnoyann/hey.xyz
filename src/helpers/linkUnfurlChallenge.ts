/**
 * Titles of anti-bot interstitials. The server filters these too, but an edge
 * cache can still hold an older response for up to a day.
 */
const CHALLENGE_TITLE_SIGNATURES = [
  "just a moment",
  "attention required",
  "visitor anti-robot",
  "anti-robot validation",
  "imunify",
  "vercel security checkpoint",
  "bir dakika lütfen",
  "bir dakika lutfen",
  // Cloudflare Turnstile's title, localized to the crawler's language.
  // "İnsan" lowercases to i + combining dot, so match from the n on.
  "confirm you are human",
  "verify you are human",
  "verifying you are human",
  "access to this page has been denied",
  "challenge verification",
  "the request could not be satisfied",
  "nsan olduğunuzu doğrula",
  "nsan olduğunu doğrula"
];

/**
 * Whole titles of bot walls too generic to match inside a longer title: an
 * article may well be called "Inside the airport security check", but a page
 * titled only "Human Verification" is never the story (Ars Technica serves
 * exactly that to crawlers).
 */
const CHALLENGE_EXACT_TITLES = new Set([
  "access denied",
  "are you a human",
  "are you a robot",
  // Google's cookie notice, served in place of the page in Europe.
  "before you continue",
  "checking your browser",
  "ddos-guard",
  "human verification",
  "just a second",
  "one more step",
  "please verify you are a human",
  "please wait",
  "robot or human",
  "security check"
]);

const normalizeChallengeTitle = (title: string): string =>
  title
    .toLowerCase()
    .trim()
    .replace(/[\s.!?…:|-]+$/u, "");

export const isChallengeTitle = (title: unknown): boolean => {
  if (typeof title !== "string") {
    return false;
  }

  const lowered = title.toLowerCase();

  return (
    CHALLENGE_EXACT_TITLES.has(normalizeChallengeTitle(title)) ||
    CHALLENGE_TITLE_SIGNATURES.some((signature) => lowered.includes(signature))
  );
};
