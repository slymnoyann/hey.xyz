import {
  LENS_USERNAME_MAX_LENGTH,
  LENS_USERNAME_MIN_LENGTH
} from "@/data/constants";
import { Regex } from "@/data/regex";

/**
 * Two or three handles next to a taken one.
 *
 * "This username is taken" on its own leaves the reader to invent a new name
 * and re-run the check, which is where most signups stop. Candidates are
 * derived from the name they already chose so the alternative still looks like
 * them, then filtered against the handles the indexer just returned.
 */
export const buildUsernameSuggestions = ({
  localName,
  takenLocalNames,
  year
}: {
  localName: string;
  takenLocalNames: readonly string[];
  year: number;
}): string[] => {
  const base = localName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");

  if (base.length < 2) {
    return [];
  }

  const taken = new Set(takenLocalNames.map((name) => name.toLowerCase()));
  const shorten = (candidate: string): string =>
    candidate.slice(0, LENS_USERNAME_MAX_LENGTH).replace(/_+$/, "");

  const candidates = [
    shorten(`${base}${year}`),
    shorten(`${base}_tr`),
    shorten(`${base}_${String(year).slice(-2)}`)
  ];

  const seen = new Set<string>();

  return candidates.filter((candidate) => {
    if (
      candidate.length < LENS_USERNAME_MIN_LENGTH ||
      candidate === base ||
      taken.has(candidate) ||
      !Regex.lensUsername.test(candidate) ||
      seen.has(candidate)
    ) {
      return false;
    }

    seen.add(candidate);
    return true;
  });
};
