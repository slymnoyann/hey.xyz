import { describe, expect, it } from "vitest";
import {
  getPostHighlightsEngagementScore,
  getPostHighlightsRankingEngagementScore,
  postHighlightsRankingStatsReady,
  prepareHighlightsExploreFeedItems
} from "@/helpers/sortExploreFeedItemsByReactions";
import type { PostFragment } from "@/indexer/generated";

const baseStats = (overrides: Record<string, number> = {}) => ({
  __typename: "PostStats" as const,
  bookmarks: overrides.bookmarks ?? 0,
  collects: 0,
  comments: overrides.comments ?? 0,
  downvotes: overrides.downvotes ?? 0,
  quotes: overrides.quotes ?? 0,
  reposts: overrides.reposts ?? 0,
  tips: overrides.tips ?? 0,
  upvotes: overrides.upvotes ?? 0
});

const basePost = (
  id: string,
  stats: ReturnType<typeof baseStats>
): PostFragment =>
  ({
    __typename: "Post",
    author: {
      __typename: "Account",
      address: "0x1111111111111111111111111111111111111111"
    },
    id,
    isDeleted: false,
    metadata: { __typename: "TextOnlyMetadata", content: "hello" },
    stats,
    timestamp: new Date().toISOString()
  }) as PostFragment;

describe("highlights ranking from Post.stats aggregates", () => {
  it("scores posts with weighted engagement from raw stats helper", () => {
    // 14*1 + 8*1.25 + 10*2 + 2*2.5 + 4*1.5 + 1*3 - 1*2
    // = 14 + 10 + 20 + 5 + 6 + 3 - 2 = 56
    expect(
      getPostHighlightsEngagementScore(
        baseStats({
          bookmarks: 8,
          comments: 10,
          downvotes: 1,
          quotes: 2,
          reposts: 4,
          tips: 1,
          upvotes: 14
        })
      )
    ).toBe(56);
  });

  it("ranks from embedded aggregates", () => {
    const post = basePost(
      "101",
      baseStats({
        bookmarks: 8,
        comments: 10,
        downvotes: 1,
        quotes: 2,
        reposts: 4,
        tips: 1,
        upvotes: 14
      })
    );

    expect(postHighlightsRankingStatsReady(post)).toBe(true);
    expect(getPostHighlightsRankingEngagementScore(post)).toBe(56);
  });

  it("sorts and filters highlights rows using aggregate scores", () => {
    const high = basePost("101", baseStats({ comments: 10, upvotes: 14 }));
    const low = basePost("102", baseStats({ comments: 4, upvotes: 2 }));

    const prepared = prepareHighlightsExploreFeedItems(
      [
        {
          id: "row-101",
          post: high,
          variant: "post"
        },
        {
          id: "row-102",
          post: low,
          variant: "post"
        }
      ],
      5
    );

    expect(prepared.map((item) => item.id)).toEqual(["row-101", "row-102"]);
  });

  it("keeps rows that meet the min score", () => {
    const post = basePost("101", baseStats({ comments: 10 }));

    const prepared = prepareHighlightsExploreFeedItems(
      [
        {
          id: "row-101",
          post,
          variant: "post"
        }
      ],
      5
    );

    expect(prepared.map((item) => item.id)).toEqual(["row-101"]);
  });

  it("does not reshuffle a painted rank snapshot when live tip stats change", () => {
    const earlier = basePost("101", baseStats({ comments: 4, upvotes: 2 }));
    const tipped = basePost(
      "102",
      baseStats({ comments: 4, tips: 8, upvotes: 2 })
    );

    const prepared = prepareHighlightsExploreFeedItems(
      [
        {
          id: "row-101",
          post: earlier,
          variant: "post"
        },
        {
          id: "row-102",
          post: tipped,
          variant: "post"
        }
      ],
      5,
      { preserveRankOrder: true }
    );

    expect(prepared.map((item) => item.id)).toEqual(["row-101", "row-102"]);
  });
});
