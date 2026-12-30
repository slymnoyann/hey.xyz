import { describe, expect, it } from "vitest";
import { resolveReactionToggleBaselineCounts } from "@/helpers/resolveReactionToggleBaselineCounts";

describe("resolveReactionToggleBaselineCounts", () => {
  it("prefers display (aggregate + shadow) over raw embeds", () => {
    expect(
      resolveReactionToggleBaselineCounts(
        "101",
        { downvotes: 1, upvotes: 6 },
        { downvotes: 0, upvotes: 2 }
      )
    ).toEqual({ downvotes: 0, upvotes: 2 });
  });

  it("uses display zeros when the badge shows zeros", () => {
    expect(
      resolveReactionToggleBaselineCounts(
        "101",
        { downvotes: 4, upvotes: 9 },
        { downvotes: 0, upvotes: 0 }
      )
    ).toEqual({ downvotes: 0, upvotes: 0 });
  });

  it("falls back to embedded aggregates when display is omitted", () => {
    expect(
      resolveReactionToggleBaselineCounts("101", { downvotes: 1, upvotes: 5 })
    ).toEqual({ downvotes: 1, upvotes: 5 });
  });
});
