/**
 * A readable title from an article URL's last path segment, for links whose
 * page could not be read (a bot wall, a timeout). News and blog URLs almost
 * always end in the headline as a slug:
 * `/ai/2026/12/gemini-notebook-upgrade-promises-93-fewer-hallucinations/` →
 * "Gemini notebook upgrade promises 93 fewer hallucinations".
 *
 * Returns "" for anything that is not clearly a headline (ids, hashes, a
 * single word), so the caller keeps showing the plain address instead.
 */
const MIN_WORDS = 3;
const MIN_REAL_WORDS = 2;

const titleFromUrlSlug = (pathQueryHash: string): string => {
  const path = pathQueryHash.split(/[?#]/)[0] ?? "";
  const segment = path.split("/").filter(Boolean).at(-1) ?? "";

  let decoded: string;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    return "";
  }

  const words = decoded
    .replace(/\.(?:html?|php|aspx?)$/i, "")
    .split(/[-_+]+/)
    .filter(Boolean);

  // Long digit or hex runs are ids, not words ("a1b2c3d4e5", "1234567").
  if (words.some((word) => /^(?=.*\d)[\da-f]{8,}$/i.test(word))) {
    return "";
  }

  const realWords = words.filter((word) => /\p{L}{3,}/u.test(word));
  if (words.length < MIN_WORDS || realWords.length < MIN_REAL_WORDS) {
    return "";
  }

  const sentence = words.join(" ").toLowerCase();

  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
};

export default titleFromUrlSlug;
