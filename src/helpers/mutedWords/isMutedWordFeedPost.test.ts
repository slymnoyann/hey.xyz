import { afterEach, describe, expect, it } from "vitest";
import { isMutedWordFeedPost } from "@/helpers/mutedWords/isMutedWordFeedPost";
import {
  clearMutedWordsSnapshot,
  setMutedWordsSnapshot
} from "@/helpers/mutedWords/mutedWordsSnapshot";
import type { MutedWord } from "@/helpers/mutedWords/types";
import type { PostFragment } from "@/indexer/generated";

const VIEWER = "0x1111111111111111111111111111111111111111";
const OTHER = "0x2222222222222222222222222222222222222222";

const mutedWord = (
  value: string,
  overrides: Partial<MutedWord> = {}
): MutedWord => ({
  actorTarget: "all",
  createdAt: "2026-09-05T00:00:00.000Z",
  expiresAt: null,
  id: value,
  targets: ["content", "tag"],
  value,
  ...overrides
});

const post = (
  content: string,
  author = OTHER,
  isFollowedByMe = false
): PostFragment =>
  ({
    __typename: "Post",
    author: {
      address: author,
      operations: { isFollowedByMe }
    },
    id: "1",
    metadata: { __typename: "TextOnlyMetadata", content }
  }) as PostFragment;

afterEach(() => {
  clearMutedWordsSnapshot();
});

describe("isMutedWordFeedPost", () => {
  it("keeps posts when no muted words are loaded", () => {
    expect(isMutedWordFeedPost(post("yay"))).toBe(false);
  });

  it("hides posts that match a muted word", () => {
    setMutedWordsSnapshot(VIEWER, [mutedWord("yay")]);
    expect(isMutedWordFeedPost(post("We're federating, yay!"))).toBe(true);
  });

  it("does not hide the viewer's own posts", () => {
    setMutedWordsSnapshot(VIEWER, [mutedWord("yay")]);
    expect(isMutedWordFeedPost(post("yay", VIEWER))).toBe(false);
  });

  it("skips followed authors when exclude-following is set", () => {
    setMutedWordsSnapshot(VIEWER, [
      mutedWord("yay", { actorTarget: "exclude-following" })
    ]);
    expect(isMutedWordFeedPost(post("yay", OTHER, true))).toBe(false);
    expect(isMutedWordFeedPost(post("yay", OTHER, false))).toBe(true);
  });
});
