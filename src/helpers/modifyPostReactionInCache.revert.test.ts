import { InMemoryCache } from "@apollo/client";
import { describe, expect, it, vi } from "vitest";
import {
  confirmedReactionToStatus,
  mergeReactionCountSources,
  readPostReactionCountsWithFallback,
  revertReactionToggleOptimisticState
} from "@/helpers/modifyPostReactionInCache";
import { setOptimisticPostReactionState } from "@/helpers/optimisticPostReactionState";
import type { PostFragment } from "@/indexer/generated";
import { PostReactionType } from "@/indexer/generated";

const post = {
  __typename: "Post",
  id: "post-1",
  operations: {
    __typename: "LoggedInPostOperations",
    hasDownvoted: false,
    hasUpvoted: true
  },
  stats: {
    __typename: "PostStats",
    downvotes: 0,
    upvotes: 5
  }
} as PostFragment;

const seedCache = (): InMemoryCache => {
  const cache = new InMemoryCache();
  cache.restore({
    Post: {
      "post-1": {
        __typename: "Post",
        id: "post-1",
        operations: {
          __typename: "LoggedInPostOperations",
          hasDownvoted: false,
          hasUpvoted: true
        },
        stats: {
          __typename: "PostStats",
          downvotes: 0,
          upvotes: 5
        }
      }
    }
  });

  return cache;
};

describe("revertReactionToggleOptimisticState", () => {
  it("restores bulk map to pre-toggle snapshot on failed add attempt", () => {
    const cache = seedCache();
    const onBulkStatusUpdate = vi.fn();
    const onCoordinatorRevert = vi.fn();
    const preToggleStatus = confirmedReactionToStatus(PostReactionType.Upvote);

    revertReactionToggleOptimisticState({
      cache,
      currentCounts: { downvotes: 0, upvotes: 6 },
      hadOpposite: false,
      isAddAttempt: true,
      onBulkStatusUpdate,
      onCoordinatorRevert,
      post,
      preToggleStatus,
      reactionType: PostReactionType.Upvote
    });

    expect(onCoordinatorRevert).toHaveBeenCalledWith(
      PostReactionType.Upvote,
      false
    );
    expect(onBulkStatusUpdate).toHaveBeenCalledWith(post.id, preToggleStatus);
  });

  it("restores bulk map to pre-toggle snapshot on failed remove attempt", () => {
    const cache = seedCache();
    const onBulkStatusUpdate = vi.fn();
    const onCoordinatorRestore = vi.fn();
    const preToggleStatus = confirmedReactionToStatus(PostReactionType.Upvote);

    revertReactionToggleOptimisticState({
      cache,
      currentCounts: { downvotes: 0, upvotes: 4 },
      isAddAttempt: false,
      onBulkStatusUpdate,
      onCoordinatorRestore,
      post,
      preToggleStatus,
      reactionType: PostReactionType.Upvote
    });

    expect(onCoordinatorRestore).toHaveBeenCalledWith(PostReactionType.Upvote);
    expect(onBulkStatusUpdate).toHaveBeenCalledWith(post.id, preToggleStatus);
  });
});

describe("confirmedReactionToStatus", () => {
  it("maps active reaction types to bulk status flags", () => {
    expect(confirmedReactionToStatus(PostReactionType.Upvote)).toEqual({
      downvoted: false,
      upvoted: true
    });
    expect(confirmedReactionToStatus(PostReactionType.Downvote)).toEqual({
      downvoted: true,
      upvoted: false
    });
    expect(confirmedReactionToStatus(null)).toEqual({
      downvoted: false,
      upvoted: false
    });
  });
});

describe("mergeReactionCountSources", () => {
  it("prefers a verified lower cache count over inflated embedded stats", () => {
    expect(
      mergeReactionCountSources(
        { downvotes: 0, upvotes: 21 },
        { downvotes: 0, upvotes: 19 },
        null
      )
    ).toEqual({ downvotes: 0, upvotes: 19 });
  });

  it("prefers verified cache over stale optimistic counts inflated by indexer stats", () => {
    expect(
      mergeReactionCountSources(
        { downvotes: 0, upvotes: 45 },
        { downvotes: 0, upvotes: 22 },
        { downvotes: 0, upvotes: 45 }
      )
    ).toEqual({ downvotes: 0, upvotes: 22 });
  });

  it("applies a fresh like delta on top of verified counts", () => {
    expect(
      mergeReactionCountSources(
        { downvotes: 0, upvotes: 45 },
        { downvotes: 0, upvotes: 22 },
        { downvotes: 0, upvotes: 46 }
      )
    ).toEqual({ downvotes: 0, upvotes: 23 });
  });

  it("ignores stale optimistic inflation during a second merge pass", () => {
    expect(
      mergeReactionCountSources(
        { downvotes: 0, upvotes: 22 },
        { downvotes: 0, upvotes: 22 },
        { downvotes: 0, upvotes: 45 }
      )
    ).toEqual({ downvotes: 0, upvotes: 22 });
  });

  it("returns the highest count from fallback, cache, and optimistic sources", () => {
    expect(
      mergeReactionCountSources(
        { downvotes: 0, upvotes: 1 },
        { downvotes: 0, upvotes: 3 },
        { downvotes: 0, upvotes: 2 }
      )
    ).toEqual({ downvotes: 0, upvotes: 3 });
  });
});

describe("readPostReactionCountsWithFallback", () => {
  it("prefers verified network counts over stale optimistic counts", () => {
    const cache = seedCache();

    setOptimisticPostReactionState("post-1", {
      counts: { downvotes: 0, upvotes: 1 },
      status: { downvoted: false, upvoted: true }
    });

    const result = readPostReactionCountsWithFallback(cache, post, {
      downvotes: 0,
      upvotes: 3
    });

    expect(result.counts.upvotes).toBe(3);
  });
});
