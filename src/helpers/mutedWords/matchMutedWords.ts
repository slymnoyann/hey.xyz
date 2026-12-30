import { isMutedWordExpired } from "@/helpers/mutedWords/mutedWordExpiry";
import type {
  MutedWord,
  MutedWordScanTarget
} from "@/helpers/mutedWords/types";

const NO_WORD_BOUNDARY_SCRIPT =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u;

const LEADING_TRAILING_PUNCTUATION = /(?:^\p{P}+|\p{P}+$)/gu;
const WORD_BOUNDARY = /[\s\n\t\r\f\v]+?/g;

export const normalizeMutedWordText = (value: string): string =>
  value
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase();

const hasInternalPunctuation = (value: string): boolean =>
  /\p{P}+/u.test(value);

const hasWhitespaceOrPunctuation = (value: string): boolean =>
  /(?:\s|\p{P})+?/u.test(value);

const matchContentWord = (
  mutedWord: string,
  postText: string,
  usesSubstringMatch: boolean
): boolean => {
  if (usesSubstringMatch && postText.includes(mutedWord)) {
    return true;
  }

  if (mutedWord.length > postText.length) {
    return false;
  }

  if (mutedWord === postText) {
    return true;
  }

  if (hasWhitespaceOrPunctuation(mutedWord) && postText.includes(mutedWord)) {
    return true;
  }

  const words = postText.split(WORD_BOUNDARY);

  for (const word of words) {
    if (word === mutedWord) {
      return true;
    }

    const wordTrimmedPunctuation = word.replace(
      LEADING_TRAILING_PUNCTUATION,
      ""
    );

    if (mutedWord === wordTrimmedPunctuation) {
      return true;
    }

    if (mutedWord.length > wordTrimmedPunctuation.length) {
      continue;
    }

    if (!hasInternalPunctuation(wordTrimmedPunctuation)) {
      continue;
    }

    if (/[/]+/.test(wordTrimmedPunctuation)) {
      return false;
    }

    const spacedWord = wordTrimmedPunctuation.replace(/\p{P}+/gu, " ");

    if (spacedWord === mutedWord) {
      return true;
    }

    const contiguousWord = spacedWord.replace(/\s/gu, "");

    if (contiguousWord === mutedWord) {
      return true;
    }

    const wordParts = wordTrimmedPunctuation.split(/\p{P}+/u);

    for (const wordPart of wordParts) {
      if (wordPart === mutedWord) {
        return true;
      }
    }
  }

  return false;
};

export const matchMutedWord = (
  word: MutedWord,
  target: MutedWordScanTarget
): boolean => {
  if (isMutedWordExpired(word.expiresAt)) {
    return false;
  }

  if (word.actorTarget === "exclude-following" && target.isFollowingAuthor) {
    return false;
  }

  const mutedWord = normalizeMutedWordText(word.value);

  if (!mutedWord) {
    return false;
  }

  const tags = target.tags.map(normalizeMutedWordText);

  if (tags.includes(mutedWord)) {
    return true;
  }

  if (!word.targets.includes("content")) {
    return false;
  }

  const postText = normalizeMutedWordText(target.text);

  if (!postText) {
    return false;
  }

  const usesSubstringMatch =
    mutedWord.length === 1 || NO_WORD_BOUNDARY_SCRIPT.test(target.text);

  return matchContentWord(mutedWord, postText, usesSubstringMatch);
};

export const findMutedWordMatch = (
  words: readonly MutedWord[],
  target: MutedWordScanTarget
): MutedWord | null => {
  for (const word of words) {
    if (matchMutedWord(word, target)) {
      return word;
    }
  }

  return null;
};

export const findMutedWordMatchInTargets = (
  words: readonly MutedWord[],
  targets: readonly MutedWordScanTarget[]
): MutedWord | null => {
  for (const target of targets) {
    const match = findMutedWordMatch(words, target);

    if (match) {
      return match;
    }
  }

  return null;
};
