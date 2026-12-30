import { describe, expect, it } from "vitest";
import { findMutedWordMatch } from "@/helpers/mutedWords/matchMutedWords";
import type {
  MutedWord,
  MutedWordScanTarget
} from "@/helpers/mutedWords/types";

const word = (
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

const target = (
  text: string,
  overrides: Partial<MutedWordScanTarget> = {}
): MutedWordScanTarget => ({
  isFollowingAuthor: false,
  tags: [],
  text,
  ...overrides
});

describe("findMutedWordMatch", () => {
  it("matches a word after trailing punctuation", () => {
    expect(
      findMutedWordMatch([word("yay")], target("We're federating, yay!"))?.value
    ).toBe("yay");
  });

  it("does not match a substring inside another word", () => {
    expect(
      findMutedWordMatch([word("ai")], target("Use your brain, Eric"))
    ).toBeNull();
  });

  it("does not expand slash compounds into contiguous words", () => {
    expect(
      findMutedWordMatch(
        [word("Andor")],
        target("Tomatoes are fruits and/or vegetables")
      )
    ).toBeNull();
  });

  it("matches hyphenated compounds as parts, phrase, and contiguous form", () => {
    const post = target("super-bad");

    expect(findMutedWordMatch([word("super")], post)?.value).toBe("super");
    expect(findMutedWordMatch([word("bad")], post)?.value).toBe("bad");
    expect(findMutedWordMatch([word("super bad")], post)?.value).toBe(
      "super bad"
    );
    expect(findMutedWordMatch([word("superbad")], post)?.value).toBe(
      "superbad"
    );
  });

  it("matches Istanbul despite Turkish dotted I", () => {
    expect(
      findMutedWordMatch([word("istanbul")], target("İstanbul'da yağmur"))
        ?.value
    ).toBe("istanbul");
  });

  it("matches diacritic-stripped Turkish words", () => {
    expect(findMutedWordMatch([word("sacma")], target("saçma"))?.value).toBe(
      "sacma"
    );
  });

  it("matches tags regardless of content target", () => {
    expect(
      findMutedWordMatch(
        [word("politics", { targets: ["tag"] })],
        target("hello", { tags: ["politics"] })
      )?.value
    ).toBe("politics");
  });

  it("does not match content when only tags are targeted", () => {
    expect(
      findMutedWordMatch(
        [word("politics", { targets: ["tag"] })],
        target("talking about politics")
      )
    ).toBeNull();
  });

  it("skips expired words", () => {
    expect(
      findMutedWordMatch(
        [word("yay", { expiresAt: "2020-01-01T00:00:00.000Z" })],
        target("We're federating, yay!")
      )
    ).toBeNull();
  });

  it("skips followed authors when exclude-following is set", () => {
    expect(
      findMutedWordMatch(
        [word("yay", { actorTarget: "exclude-following" })],
        target("yay", { isFollowingAuthor: true })
      )
    ).toBeNull();

    expect(
      findMutedWordMatch(
        [word("yay", { actorTarget: "exclude-following" })],
        target("yay", { isFollowingAuthor: false })
      )?.value
    ).toBe("yay");
  });

  it("substring-matches CJK text", () => {
    expect(
      findMutedWordMatch(
        [word("インターネット")],
        target("今日はインターネットが遅い")
      )?.value
    ).toBe("インターネット");
  });
});
