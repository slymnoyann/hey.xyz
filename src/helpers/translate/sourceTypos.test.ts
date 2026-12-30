import { describe, expect, test } from "vitest";
import { buildTranslationUserMessage } from "../../../supabase/functions/_shared/translationCore";
import {
  collectSourceTypos,
  MAX_TYPO_HINTS
} from "../../../supabase/functions/_shared/translationTypos";

describe("collectSourceTypos", () => {
  test("reads a headline typo as the phrase the author meant", () => {
    const hints = collectSourceTypos(
      "BIG BRAKING NEWS: Securitize launches trading for 13 stocks"
    );

    // `braking` is a real word, so nothing in the text signals the mistake and
    // the model translated vehicle brakes ("BÜYÜK FREN HABERİ").
    expect(hints).toEqual([
      { found: "BRAKING NEWS", intended: "breaking news" }
    ]);
  });

  test("keeps the author's own spelling in the hint", () => {
    const [hint] = collectSourceTypos("big braking news for you all");

    expect(hint.found).toBe("braking news");
  });

  test("tolerates drifted spacing and apostrophes", () => {
    expect(collectSourceTypos("Look at this sneak  peak")[0].intended).toBe(
      "sneak peek"
    );
    expect(collectSourceTypos("It could  of worked")[0].intended).toBe(
      "could have"
    );
  });

  test("does not fire on text that really is about the other word", () => {
    for (const content of [
      "The brakes failed on the highway yesterday.",
      "He was braking hard into the corner.",
      "The peak of the mountain was covered in snow.",
      "I could have gone, but I stayed home."
    ]) {
      expect(collectSourceTypos(content)).toEqual([]);
    }
  });

  test("does not mistake a longer word for the typo", () => {
    expect(
      collectSourceTypos("Breaks are needed after a long sprint.")
    ).toEqual([]);
    expect(collectSourceTypos("Breaking news: the market is up.")).toEqual([]);
  });

  test("caps how many hints a post pays for", () => {
    const hints = collectSourceTypos(
      "braking news, a sneak peak, a mute point and a free reign"
    );

    expect(hints).toHaveLength(MAX_TYPO_HINTS);
  });
});

describe("typo hints in the user message", () => {
  test("travel only when the text contains one", () => {
    const plain = buildTranslationUserMessage("Turkish", "tr", ["hello"]);
    const typo = buildTranslationUserMessage(
      "Turkish",
      "tr",
      ["BIG BRAKING NEWS: Securitize launches trading"],
      undefined,
      { typos: collectSourceTypos("BIG BRAKING NEWS: Securitize launches") }
    );

    expect(plain).not.toContain("typos");
    expect(typo).toContain('"typos":[{"found":"BRAKING NEWS"');
  });

  test("stay with their own job in a packed call", () => {
    const packed = buildTranslationUserMessage(
      "Turkish",
      "tr",
      ["BRAKING NEWS: one", "a normal post"],
      undefined,
      {
        jobSegmentCounts: [1, 1],
        jobs: [
          {
            segmentCount: 1,
            typos: [{ found: "BRAKING NEWS", intended: "breaking news" }]
          },
          { segmentCount: 1 }
        ]
      }
    );

    const parsed = JSON.parse(packed) as {
      jobs: Array<{ typos?: unknown }>;
      typos?: unknown;
    };

    expect(parsed.typos).toBeUndefined();
    expect(parsed.jobs[0].typos).toEqual([
      { found: "BRAKING NEWS", intended: "breaking news" }
    ]);
    expect(parsed.jobs[1].typos).toBeUndefined();
  });
});
