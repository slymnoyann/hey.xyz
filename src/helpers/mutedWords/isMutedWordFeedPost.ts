import isSameAddress from "@/helpers/isSameAddress";
import { collectMutedWordScanTargets } from "@/helpers/mutedWords/collectMutedWordScanTargets";
import { findMutedWordMatchInTargets } from "@/helpers/mutedWords/matchMutedWords";
import { getMutedWordsSnapshot } from "@/helpers/mutedWords/mutedWordsSnapshot";
import type { MutedWord } from "@/helpers/mutedWords/types";
import { resolveTargetPostFromAny } from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";

export const getMutedWordFeedMatch = (
  post: AnyPostFragment
): MutedWord | null => {
  const snapshot = getMutedWordsSnapshot();

  if (!snapshot.viewerAddress || snapshot.words.length === 0) {
    return null;
  }

  const targetPost = resolveTargetPostFromAny(post);

  if (!targetPost) {
    return null;
  }

  if (isSameAddress(snapshot.viewerAddress, targetPost.author.address)) {
    return null;
  }

  return findMutedWordMatchInTargets(
    snapshot.words,
    collectMutedWordScanTargets(post)
  );
};

export const isMutedWordFeedPost = (post: AnyPostFragment): boolean =>
  Boolean(getMutedWordFeedMatch(post));
