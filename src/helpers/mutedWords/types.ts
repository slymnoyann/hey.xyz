export const MUTED_WORDS_MAX_COUNT = 100;
export const MUTED_WORDS_MAX_VALUE_LENGTH = 100;

export type MutedWordTarget = "content" | "tag";
export type MutedWordActorTarget = "all" | "exclude-following";
export type MutedWordDuration = "24_hours" | "30_days" | "7_days" | "forever";

export interface MutedWord {
  actorTarget: MutedWordActorTarget;
  createdAt: string;
  expiresAt: string | null;
  id: string;
  targets: MutedWordTarget[];
  value: string;
}

export interface MutedWordScanTarget {
  isFollowingAuthor: boolean;
  tags: readonly string[];
  text: string;
}
