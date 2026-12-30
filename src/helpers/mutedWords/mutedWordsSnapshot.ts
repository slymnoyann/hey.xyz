import type { MutedWord } from "@/helpers/mutedWords/types";

const EMPTY_WORDS: readonly MutedWord[] = [];

interface MutedWordsSnapshot {
  revision: number;
  viewerAddress: string | null;
  words: readonly MutedWord[];
}

let currentSnapshot: MutedWordsSnapshot = {
  revision: 0,
  viewerAddress: null,
  words: EMPTY_WORDS
};

const listeners = new Set<() => void>();

const fingerprintMutedWords = (
  viewerAddress: string | null,
  words: readonly MutedWord[]
): string =>
  `${viewerAddress ?? ""}|${words
    .map(
      (word) =>
        `${word.id}:${word.value}:${word.targets.toSorted().join(",")}:${word.actorTarget}:${word.expiresAt ?? ""}`
    )
    .join("|")}`;

const notifyRevision = (): void => {
  currentSnapshot = {
    ...currentSnapshot,
    revision: currentSnapshot.revision + 1
  };

  for (const listener of listeners) {
    listener();
  }
};

export const getMutedWordsSnapshot = (): MutedWordsSnapshot => currentSnapshot;

export const getMutedWordsRevision = (): number => currentSnapshot.revision;

export const subscribeMutedWordsRevision = (
  listener: () => void
): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const setMutedWordsSnapshot = (
  viewerAddress: string,
  words: readonly MutedWord[]
): void => {
  const nextFingerprint = fingerprintMutedWords(viewerAddress, words);
  const currentFingerprint = fingerprintMutedWords(
    currentSnapshot.viewerAddress,
    currentSnapshot.words
  );

  if (nextFingerprint === currentFingerprint) {
    return;
  }

  currentSnapshot = {
    revision: currentSnapshot.revision,
    viewerAddress,
    words
  };
  notifyRevision();
};

export const clearMutedWordsSnapshot = (): void => {
  if (
    currentSnapshot.viewerAddress === null &&
    currentSnapshot.words.length === 0
  ) {
    return;
  }

  currentSnapshot = {
    revision: currentSnapshot.revision,
    viewerAddress: null,
    words: EMPTY_WORDS
  };
  notifyRevision();
};
