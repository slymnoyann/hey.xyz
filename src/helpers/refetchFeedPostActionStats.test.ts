import type { ApolloClient } from "@apollo/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  isPostActionStatsStale,
  markPostActionStatsFresh,
  resetPostActionFreshnessForTests
} from "@/helpers/postActionFreshness";
import { optimisticShareStatStore } from "@/store/non-persisted/post/useOptimisticShareStatStore";
import {
  refetchFeedPostActionStats,
  refreshStalePostActionStats
} from "./refetchFeedPostActionStats";

const createMockClient = (items: unknown[] = []) => {
  const query = vi.fn().mockResolvedValue({
    data: {
      posts: {
        items
      }
    }
  });

  return {
    client: { query } as unknown as ApolloClient<object>,
    query
  };
};

describe("refreshStalePostActionStats", () => {
  beforeEach(() => {
    resetPostActionFreshnessForTests();
    optimisticShareStatStore.getState().clearOptimisticComment("p1");
    optimisticShareStatStore.getState().clearOptimisticRepost("p1");
  });

  it("skips network requests when all posts are already fresh", async () => {
    const { client, query } = createMockClient();
    markPostActionStatsFresh(["p1", "p2"]);

    await refreshStalePostActionStats(client, ["p1", "p2"], {
      includeViews: false
    });

    expect(query).not.toHaveBeenCalled();
  });

  it("batches up to 50 stale posts into a single request and marks them fresh", async () => {
    const { client, query } = createMockClient([
      {
        __typename: "Post",
        id: "p1",
        operations: { hasBookmarked: true, hasUpvoted: true },
        stats: { bookmarks: 2, comments: 5, quotes: 1, reposts: 3, upvotes: 9 }
      }
    ]);

    optimisticShareStatStore.getState().bumpOptimisticComment("p1", 4);
    optimisticShareStatStore.getState().bumpOptimisticRepost("p1", 2);

    await refreshStalePostActionStats(client, ["p1", "p2"], {
      includeViews: false
    });

    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]?.[0]?.fetchPolicy).toBe("network-only");
    expect(query.mock.calls[0]?.[0]?.variables).toEqual({
      request: {
        filter: { posts: ["p1", "p2"] },
        pageSize: "FIFTY"
      }
    });
    expect(isPostActionStatsStale("p1")).toBe(false);
    expect(isPostActionStatsStale("p2")).toBe(false);
    // Server caught up to baseline+1 -> optimistic deltas are cleared.
    expect(
      optimisticShareStatStore.getState().commentDeltas.p1
    ).toBeUndefined();
    expect(optimisticShareStatStore.getState().repostDeltas.p1).toBeUndefined();
  });

  it("forces refresh on manual refetchFeedPostActionStats even when fresh", async () => {
    const { client, query } = createMockClient();
    markPostActionStatsFresh(["p1"]);

    await refetchFeedPostActionStats(client, ["p1"]);

    expect(query).toHaveBeenCalledTimes(1);
  });
});
