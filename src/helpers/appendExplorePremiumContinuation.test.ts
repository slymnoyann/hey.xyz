import { describe, expect, it } from "vitest";
import { appendExplorePremiumContinuation } from "@/helpers/appendExplorePremiumContinuation";
import type { ExplorePostFeedVirtualItem } from "@/helpers/collapseAdjacentExploreReposts";
import type { AnyPostFragment } from "@/indexer/generated";

const asPost = (id: string): AnyPostFragment =>
  ({ __typename: "Post", id }) as AnyPostFragment;

describe("appendExplorePremiumContinuation", () => {
  it("appends premium posts in the order they were shared", () => {
    const ranked: ExplorePostFeedVirtualItem[] = [
      { id: "ranked", post: asPost("ranked"), variant: "post" }
    ];

    const merged = appendExplorePremiumContinuation(ranked, [
      asPost("newer"),
      asPost("older")
    ]);

    expect(merged.map((item) => item.id)).toEqual(["ranked", "newer", "older"]);
  });

  it("does not repeat a post already shown in the ranked head", () => {
    const ranked: ExplorePostFeedVirtualItem[] = [
      { id: "shown", post: asPost("shown"), variant: "post" }
    ];

    const merged = appendExplorePremiumContinuation(ranked, [
      asPost("shown"),
      asPost("next")
    ]);

    expect(merged.map((item) => item.id)).toEqual(["shown", "next"]);
  });

  it("does not repeat the original when its repost was already shown", () => {
    const ranked: ExplorePostFeedVirtualItem[] = [
      {
        id: "repost-1",
        post: {
          __typename: "Repost",
          id: "repost-1",
          repostOf: { id: "original" }
        } as AnyPostFragment,
        variant: "post"
      }
    ];

    const merged = appendExplorePremiumContinuation(ranked, [
      asPost("original"),
      asPost("other")
    ]);

    expect(merged.map((item) => item.id)).toEqual(["repost-1", "other"]);
  });
});
