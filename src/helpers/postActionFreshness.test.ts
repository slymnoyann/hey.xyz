import { beforeEach, describe, expect, it } from "vitest";
import {
  clearPostActionStatsInFlight,
  collectFreshPostStatIdsFromGraphqlData,
  filterStalePostActionIds,
  isPostActionStatsStale,
  markPostActionStatsFresh,
  markPostActionStatsInFlight,
  markPostActionStatsStale,
  POST_ACTION_STATS_STALE_MS,
  resetPostActionFreshnessForTests
} from "./postActionFreshness";

describe("postActionFreshness", () => {
  beforeEach(() => {
    resetPostActionFreshnessForTests();
  });

  it("treats unseen posts as stale and recently marked posts as fresh", () => {
    expect(isPostActionStatsStale("100", 1_000)).toBe(true);

    markPostActionStatsFresh(["100"], 1_000);
    expect(
      isPostActionStatsStale("100", 1_000 + POST_ACTION_STATS_STALE_MS - 1)
    ).toBe(false);
    expect(
      isPostActionStatsStale("100", 1_000 + POST_ACTION_STATS_STALE_MS)
    ).toBe(true);
  });

  it("filters out fresh, duplicate, and in-flight IDs unless forced", () => {
    markPostActionStatsFresh(["1"], 5_000);
    markPostActionStatsInFlight(["2"]);

    expect(
      filterStalePostActionIds(["1", "2", "3", "3", "4"], { now: 6_000 })
    ).toEqual(["3", "4"]);

    // Even when forced, in-flight IDs stay deduplicated.
    expect(
      filterStalePostActionIds(["1", "2", "3"], { force: true, now: 6_000 })
    ).toEqual(["1", "3"]);

    clearPostActionStatsInFlight(["2"]);
    expect(filterStalePostActionIds(["2"], { now: 6_000 })).toEqual(["2"]);

    markPostActionStatsStale(["1"]);
    expect(filterStalePostActionIds(["1"], { now: 6_000 })).toEqual(["1"]);
  });

  it("collects only post IDs whose stats block arrived in GraphQL payloads", () => {
    const ids = collectFreshPostStatIdsFromGraphqlData({
      post: {
        __typename: "Repost",
        id: "repost-1",
        repostOf: {
          __typename: "Post",
          id: "orig-1",
          quoteOf: {
            __typename: "Post",
            id: "quote-1",
            stats: { upvotes: 4 }
          },
          stats: { comments: 2, upvotes: 10 }
        }
      },
      posts: {
        items: [
          { __typename: "Post", id: "no-stats-post" },
          { __typename: "Post", id: "with-stats", stats: { upvotes: 1 } }
        ]
      },
      timeline: {
        items: [
          {
            comments: [
              { __typename: "Post", id: "comment-1", stats: { upvotes: 3 } }
            ],
            primary: {
              __typename: "Post",
              id: "timeline-1",
              stats: { reposts: 1 }
            }
          }
        ]
      }
    });

    expect(new Set(ids)).toEqual(
      new Set(["orig-1", "quote-1", "with-stats", "timeline-1", "comment-1"])
    );
    expect(ids).not.toContain("repost-1");
    expect(ids).not.toContain("no-stats-post");
  });
});
