import { describe, expect, it } from "vitest";
import { getHighlightsWindowCutoffMs } from "@/data/highlightsFeed";
import {
  filterAnyPostsWithinHighlightsWindow,
  getAnyPostHighlightsWindowTimestampMs
} from "@/helpers/filterHighlightsWindowPosts";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

const basePost = (id: string, timestamp: string): PostFragment =>
  ({
    __typename: "Post",
    author: {
      __typename: "Account",
      address: "0x1111111111111111111111111111111111111111"
    },
    id,
    isDeleted: false,
    metadata: { __typename: "TextOnlyMetadata", content: "hello" },
    stats: {
      __typename: "PostStats",
      bookmarks: 0,
      collects: 0,
      comments: 0,
      downvotes: 0,
      quotes: 0,
      reposts: 0,
      tips: 0,
      upvotes: 0
    },
    timestamp
  }) as PostFragment;

describe("filterHighlightsWindowPosts", () => {
  it("keeps posts inside the rolling 72h window", () => {
    const now = Date.UTC(2026, 6, 22, 12, 0, 0);
    const cutoff = getHighlightsWindowCutoffMs(now);
    const recent = basePost(
      "recent",
      new Date(now - 36 * 60 * 60 * 1000).toISOString()
    );
    const old = basePost(
      "old",
      new Date(now - 73 * 60 * 60 * 1000).toISOString()
    );

    expect(
      getAnyPostHighlightsWindowTimestampMs(recent)
    ).toBeGreaterThanOrEqual(cutoff);
    expect(getAnyPostHighlightsWindowTimestampMs(old)).toBeLessThan(cutoff);

    const filtered = filterAnyPostsWithinHighlightsWindow(
      [recent, old] as AnyPostFragment[],
      cutoff
    );

    expect(filtered.map((post) => post.id)).toEqual(["recent"]);
  });
});
