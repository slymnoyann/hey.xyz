import { describe, expect, it } from "vitest";
import { mergePostReactionAggregateWithShadow } from "@/helpers/postShadow";

describe("mergePostReactionAggregateWithShadow", () => {
  it("returns capped aggregates when no shadow exists", () => {
    expect(
      mergePostReactionAggregateWithShadow({ downvotes: 2, upvotes: 5 }, null)
    ).toEqual({ downvotes: 2, upvotes: 5 });
  });

  it("prefers absolute shadow counts over aggregates", () => {
    expect(
      mergePostReactionAggregateWithShadow(
        { downvotes: 2, upvotes: 5 },
        {
          counts: { downvotes: 0, upvotes: 6 },
          status: { downvoted: false, upvoted: true }
        }
      )
    ).toEqual({ downvotes: 0, upvotes: 6 });
  });
});
