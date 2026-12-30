import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import { HIGHLIGHTS_MIN_ENGAGEMENT_SCORE } from "@/data/highlightsFeed";
import {
  type HighlightsRankPost,
  orderHighlightsRankPostIds
} from "@/helpers/highlightsRankPosts";

const makeRankPost = (
  overrides: Partial<HighlightsRankPost> & { id: string; upvotes: number }
): HighlightsRankPost =>
  ({
    __typename: "Post",
    app: { address: HEY_APP },
    author: {
      address: "0xabc",
      operations: {
        hasBlockedMe: false,
        id: "op",
        isBlockedByMe: false,
        isFollowedByMe: false,
        isMutedByMe: false
      }
    },
    feed: { address: "0xfeed", group: null },
    id: overrides.id,
    isDeleted: false,
    operations: {
      hasReported: false,
      id: "post-op",
      isNotInterested: false
    },
    stats: {
      bookmarks: 0,
      comments: 0,
      downvotes: 0,
      quotes: 0,
      reposts: 0,
      tips: 0,
      upvotes: overrides.upvotes
    },
    timestamp: new Date().toISOString(),
    ...overrides
  }) as HighlightsRankPost;

describe("orderHighlightsRankPostIds", () => {
  it("returns final score order without provisional ties from input order", () => {
    const ordered = orderHighlightsRankPostIds([
      makeRankPost({ id: "low", upvotes: HIGHLIGHTS_MIN_ENGAGEMENT_SCORE }),
      makeRankPost({
        id: "high",
        upvotes: HIGHLIGHTS_MIN_ENGAGEMENT_SCORE + 20
      }),
      makeRankPost({ id: "mid", upvotes: HIGHLIGHTS_MIN_ENGAGEMENT_SCORE + 5 })
    ]);

    expect(ordered).toEqual(["high", "mid", "low"]);
  });

  it("drops posts below the min engagement score", () => {
    const ordered = orderHighlightsRankPostIds([
      makeRankPost({ id: "keep", upvotes: HIGHLIGHTS_MIN_ENGAGEMENT_SCORE }),
      makeRankPost({ id: "drop", upvotes: HIGHLIGHTS_MIN_ENGAGEMENT_SCORE - 1 })
    ]);

    expect(ordered).toEqual(["keep"]);
  });

  it("lets a followed author pass a slightly lower raw score", () => {
    const ordered = orderHighlightsRankPostIds([
      makeRankPost({
        author: {
          address: "0xstranger",
          operations: {
            hasBlockedMe: false,
            id: "stranger",
            isBlockedByMe: false,
            isFollowedByMe: false,
            isMutedByMe: false
          }
        },
        id: "stranger",
        upvotes: 11
      }),
      makeRankPost({
        author: {
          address: "0xfollowed",
          operations: {
            hasBlockedMe: false,
            id: "followed",
            isBlockedByMe: false,
            isFollowedByMe: true,
            isMutedByMe: false
          }
        },
        id: "followed",
        upvotes: 10
      })
    ]);

    expect(ordered).toEqual(["followed", "stranger"]);
  });

  it("does not let affinity pass a much higher raw score", () => {
    const ordered = orderHighlightsRankPostIds([
      makeRankPost({
        author: {
          address: "0xstranger",
          operations: {
            hasBlockedMe: false,
            id: "stranger",
            isBlockedByMe: false,
            isFollowedByMe: false,
            isMutedByMe: false
          }
        },
        id: "stranger",
        upvotes: 20
      }),
      makeRankPost({
        author: {
          address: "0xfollowed",
          operations: {
            hasBlockedMe: false,
            id: "followed",
            isBlockedByMe: false,
            isFollowedByMe: true,
            isMutedByMe: false
          }
        },
        id: "followed",
        upvotes: 10
      })
    ]);

    expect(ordered).toEqual(["stranger", "followed"]);
  });

  it("applies group membership once, even when the author is also followed", () => {
    const ordered = orderHighlightsRankPostIds(
      [
        makeRankPost({
          author: {
            address: "0xplain",
            operations: {
              hasBlockedMe: false,
              id: "plain",
              isBlockedByMe: false,
              isFollowedByMe: false,
              isMutedByMe: false
            }
          },
          id: "plain",
          upvotes: 13
        }),
        makeRankPost({
          author: {
            address: "0xboth",
            operations: {
              hasBlockedMe: false,
              id: "both",
              isBlockedByMe: false,
              isFollowedByMe: true,
              isMutedByMe: false
            }
          },
          feed: { address: "0xfeed", group: { address: "0xGROUP" } },
          id: "both",
          upvotes: 10
        })
      ],
      { memberGroupAddresses: new Set(["0xgroup"]) }
    );

    expect(ordered).toEqual(["plain", "both"]);
  });

  it("moves a repeat post from the same author behind a close neighbor", () => {
    const ordered = orderHighlightsRankPostIds([
      makeRankPost({
        author: {
          address: "0xauthor",
          operations: {
            hasBlockedMe: false,
            id: "author",
            isBlockedByMe: false,
            isFollowedByMe: false,
            isMutedByMe: false
          }
        },
        id: "second",
        upvotes: 12
      }),
      makeRankPost({
        author: {
          address: "0xneighbor",
          operations: {
            hasBlockedMe: false,
            id: "neighbor",
            isBlockedByMe: false,
            isFollowedByMe: false,
            isMutedByMe: false
          }
        },
        id: "neighbor",
        upvotes: 11
      }),
      makeRankPost({
        author: {
          address: "0xauthor",
          operations: {
            hasBlockedMe: false,
            id: "author-2",
            isBlockedByMe: false,
            isFollowedByMe: false,
            isMutedByMe: false
          }
        },
        id: "first",
        upvotes: 20
      })
    ]);

    expect(ordered).toEqual(["first", "neighbor", "second"]);
  });

  it("applies exponential repeat decay and spaces same-author posts by at least 3 other authors", () => {
    const postBy = (address: string, id: string, upvotes: number) =>
      makeRankPost({
        author: {
          address,
          operations: {
            hasBlockedMe: false,
            id: `${address}-${id}`,
            isBlockedByMe: false,
            isFollowedByMe: false,
            isMutedByMe: false
          }
        },
        id,
        upvotes
      });

    // Author A has 3 huge posts: 100 -> 100, 99 -> 71.28, 98 -> 50.80.
    // Even though A's 2nd and 3rd posts outscore B, C, D, E, spacing puts
    // at least 3 distinct authors between A's posts.
    const ordered = orderHighlightsRankPostIds([
      postBy("0xA", "a1", 100),
      postBy("0xA", "a2", 99),
      postBy("0xA", "a3", 98),
      postBy("0xB", "b1", 20),
      postBy("0xC", "c1", 19),
      postBy("0xD", "d1", 18),
      postBy("0xE", "e1", 17),
      postBy("0xF", "f1", 16),
      postBy("0xG", "g1", 15)
    ]);

    expect(ordered).toEqual([
      "a1",
      "b1",
      "c1",
      "d1",
      "a2",
      "e1",
      "f1",
      "g1",
      "a3"
    ]);
  });

  it("decays a third post from the same author below a fourth-place rival", () => {
    const postBy = (address: string, id: string, upvotes: number) =>
      makeRankPost({
        author: {
          address,
          operations: {
            hasBlockedMe: false,
            id: `${address}-${id}`,
            isBlockedByMe: false,
            isFollowedByMe: false,
            isMutedByMe: false
          }
        },
        id,
        upvotes
      });

    // A's 3rd post (upvotes=20) gets 20 * 0.72^2 = 10.368 < rival (upvotes=12).
    const ordered = orderHighlightsRankPostIds([
      postBy("0xA", "a1", 50),
      postBy("0xA", "a2", 40),
      postBy("0xA", "a3", 20),
      postBy("0xB", "b1", 30),
      postBy("0xC", "c1", 25),
      postBy("0xD", "d1", 22),
      postBy("0xE", "e1", 15),
      postBy("0xF", "f1", 14),
      postBy("0xG", "g1", 13),
      postBy("0xH", "rival", 12)
    ]);

    expect(ordered.indexOf("rival")).toBeLessThan(ordered.indexOf("a3"));
  });

  it("keeps a below-threshold post out even when the author is followed", () => {
    const ordered = orderHighlightsRankPostIds([
      makeRankPost({
        author: {
          address: "0xfollowed",
          operations: {
            hasBlockedMe: false,
            id: "followed",
            isBlockedByMe: false,
            isFollowedByMe: true,
            isMutedByMe: false
          }
        },
        id: "thin",
        upvotes: HIGHLIGHTS_MIN_ENGAGEMENT_SCORE - 1
      })
    ]);

    expect(ordered).toEqual([]);
  });
});
