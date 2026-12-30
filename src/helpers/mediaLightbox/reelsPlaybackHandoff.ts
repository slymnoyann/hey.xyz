import type { Src } from "@livepeer/react";

interface ReelsPlaybackHandoff {
  postId: string;
  src: Src[];
}

let handoff: ReelsPlaybackHandoff | null = null;

export const setReelsPlaybackHandoff = (
  next: ReelsPlaybackHandoff | null
): void => {
  handoff = next;
};

export const getReelsPlaybackHandoff = (postId: string): Src[] | null => {
  if (!handoff || handoff.postId !== postId || handoff.src.length === 0) {
    return null;
  }

  return handoff.src;
};

export const clearReelsPlaybackHandoff = (): void => {
  handoff = null;
};
