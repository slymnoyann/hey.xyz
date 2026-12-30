import { InMemoryCache } from "@apollo/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyOptimisticRepostUndo,
  finalizeOptimisticCommentPublish,
  finalizeOptimisticQuotePublish,
  finalizeOptimisticRepostPublish,
  finalizeOptimisticRepostUndo,
  resolveEffectiveCommentDelta,
  resolveEffectiveShareDelta,
  revertOptimisticRepostUndo,
  syncOptimisticCommentWhenSettled
} from "@/helpers/optimisticShareStatActions";
import { POST_SHARE_STATS_VIEW_FRAGMENT } from "@/helpers/postShareStatsFragment";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { optimisticShareStatStore } from "@/store/non-persisted/post/useOptimisticShareStatStore";

const setPostOperationOptimisticFlag = vi.fn();
const revertPostOperationOptimisticFlag = vi.fn();
const bumpPostShareStatInCache = vi.fn();
const setPostShareStatsInCache = vi.fn();

vi.mock("@/helpers/bumpPostShareStatInCache", () => ({
  bumpPostShareStatInCache: (...args: unknown[]) =>
    bumpPostShareStatInCache(...args),
  setPostShareStatsInCache: (...args: unknown[]) =>
    setPostShareStatsInCache(...args)
}));

vi.mock("@/helpers/optimisticPostOperationsInCache", () => ({
  revertPostOperationOptimisticFlag: (...args: unknown[]) =>
    revertPostOperationOptimisticFlag(...args),
  setPostOperationOptimisticFlag: (...args: unknown[]) =>
    setPostOperationOptimisticFlag(...args)
}));

const POST_ID = "post-1";
const operations = {
  __typename: "LoggedInPostOperations" as const,
  id: "ops-1"
};
const cache = {} as Parameters<typeof applyOptimisticRepostUndo>[0];

const resetStore = () => {
  optimisticShareStatStore.setState({
    commentBaselines: {},
    commentDeltas: {},
    quoteBaselines: {},
    quoteDeltas: {},
    repostBaselines: {},
    repostDeltas: {}
  });
};

const visibleReposts = (apolloReposts: number): number => {
  const { repostBaselines, repostDeltas } = optimisticShareStatStore.getState();

  return sanitizePostStatCount(
    apolloReposts +
      resolveEffectiveShareDelta(
        apolloReposts,
        repostDeltas[POST_ID] ?? 0,
        repostBaselines[POST_ID]
      )
  );
};

describe("optimisticShareStatActions", () => {
  beforeEach(() => {
    resetStore();
    setPostOperationOptimisticFlag.mockClear();
    revertPostOperationOptimisticFlag.mockClear();
    bumpPostShareStatInCache.mockClear();
    setPostShareStatsInCache.mockClear();
  });

  it("cancels in-flight repost delta when undo apply sees pending +1", () => {
    optimisticShareStatStore.getState().bumpOptimisticRepost(POST_ID, 5);

    const mode = applyOptimisticRepostUndo(cache, POST_ID, operations, 5);

    expect(mode).toBe("inFlightCancel");
    expect(
      optimisticShareStatStore.getState().repostDeltas[POST_ID]
    ).toBeUndefined();
    expect(visibleReposts(5)).toBe(5);
    expect(setPostOperationOptimisticFlag).toHaveBeenCalledWith(
      cache,
      operations,
      "hasReposted",
      false
    );
  });

  it("applies temporary -1 when undo apply sees no pending repost delta", () => {
    const mode = applyOptimisticRepostUndo(cache, POST_ID, operations, 3);

    expect(mode).toBe("onChainDecrement");
    expect(optimisticShareStatStore.getState().repostDeltas[POST_ID]).toBe(-1);
    expect(visibleReposts(3)).toBe(2);
  });

  it("reverts in-flight cancel by restoring pending +1", () => {
    optimisticShareStatStore.getState().bumpOptimisticRepost(POST_ID, 4);
    const mode = applyOptimisticRepostUndo(cache, POST_ID, operations, 4);

    revertOptimisticRepostUndo(cache, POST_ID, operations, mode, 4);

    expect(optimisticShareStatStore.getState().repostDeltas[POST_ID]).toBe(1);
    expect(visibleReposts(4)).toBe(5);
    expect(revertPostOperationOptimisticFlag).toHaveBeenCalledWith(
      cache,
      operations,
      "hasReposted"
    );
  });

  it("reverts on-chain decrement by restoring temporary delta", () => {
    const mode = applyOptimisticRepostUndo(cache, POST_ID, operations, 2);

    revertOptimisticRepostUndo(cache, POST_ID, operations, mode, 2);

    expect(
      optimisticShareStatStore.getState().repostDeltas[POST_ID]
    ).toBeUndefined();
    expect(visibleReposts(2)).toBe(2);
  });

  it("clears repost delta on finalize", () => {
    applyOptimisticRepostUndo(cache, POST_ID, operations, 1);

    finalizeOptimisticRepostUndo(cache, POST_ID);

    expect(
      optimisticShareStatStore.getState().repostDeltas[POST_ID]
    ).toBeUndefined();
  });

  it("suppresses share delta when cache already advanced past baseline", () => {
    expect(resolveEffectiveShareDelta(1, 1, 0)).toBe(0);
    expect(resolveEffectiveShareDelta(0, 1, 0)).toBe(1);
    expect(resolveEffectiveCommentDelta(1, 1, 0)).toBe(0);
    expect(resolveEffectiveCommentDelta(0, 1, 0)).toBe(1);
  });

  it("suppresses optimistic +1 once server catch-up matches expected count", () => {
    optimisticShareStatStore.getState().bumpOptimisticRepost(POST_ID, 5);

    expect(visibleReposts(5)).toBe(6);
    expect(visibleReposts(6)).toBe(6);
  });

  it("clears optimistic comment delta once aggregate count catches up", () => {
    optimisticShareStatStore.getState().bumpOptimisticComment(POST_ID, 0);

    const cleared = syncOptimisticCommentWhenSettled(POST_ID, 1, 1, 0);

    expect(cleared).toBe(true);
    expect(
      optimisticShareStatStore.getState().commentDeltas[POST_ID]
    ).toBeUndefined();
  });

  it("keeps optimistic delta until aggregate reaches the expected count", () => {
    optimisticShareStatStore.getState().bumpOptimisticComment(POST_ID, 1);

    const cleared = syncOptimisticCommentWhenSettled(POST_ID, 1, 1, 1);

    expect(cleared).toBe(false);
    expect(optimisticShareStatStore.getState().commentDeltas[POST_ID]).toBe(1);
  });

  it("finalizes comment publish with bump only when cache is still at baseline", () => {
    const apolloCache = new InMemoryCache();
    apolloCache.restore({
      Post: {
        [POST_ID]: {
          __typename: "Post",
          id: POST_ID,
          stats: {
            __typename: "PostStats",
            comments: 0,
            quotes: 0,
            reposts: 0
          }
        }
      }
    });

    optimisticShareStatStore.getState().bumpOptimisticComment(POST_ID, 0);

    finalizeOptimisticCommentPublish(apolloCache, {
      __typename: "Post",
      id: POST_ID,
      operations,
      stats: { comments: 0 }
    });

    expect(setPostShareStatsInCache).toHaveBeenCalledWith(
      apolloCache,
      POST_ID,
      { comments: 1 }
    );
    expect(bumpPostShareStatInCache).not.toHaveBeenCalled();
    expect(
      optimisticShareStatStore.getState().commentDeltas[POST_ID]
    ).toBeUndefined();
  });

  it("finalizes comment publish without bump when cache already reflects the comment", () => {
    const apolloCache = new InMemoryCache();
    apolloCache.writeFragment({
      data: {
        __typename: "Post",
        id: POST_ID,
        stats: {
          __typename: "PostStats",
          comments: 1,
          quotes: 0,
          reposts: 0
        }
      },
      fragment: POST_SHARE_STATS_VIEW_FRAGMENT,
      fragmentName: "PostShareStatsView",
      id: `Post:${POST_ID}`
    });

    optimisticShareStatStore.getState().bumpOptimisticComment(POST_ID, 0);

    finalizeOptimisticCommentPublish(apolloCache, {
      __typename: "Post",
      id: POST_ID,
      operations,
      stats: { comments: 0 }
    });

    expect(bumpPostShareStatInCache).not.toHaveBeenCalled();
    expect(setPostShareStatsInCache).not.toHaveBeenCalled();
    expect(
      optimisticShareStatStore.getState().commentDeltas[POST_ID]
    ).toBeUndefined();
  });

  it("finalizes quote publish without double-count when cache already advanced", () => {
    const apolloCache = new InMemoryCache();
    apolloCache.writeFragment({
      data: {
        __typename: "Post",
        id: POST_ID,
        stats: {
          __typename: "PostStats",
          comments: 0,
          quotes: 2,
          reposts: 0
        }
      },
      fragment: POST_SHARE_STATS_VIEW_FRAGMENT,
      fragmentName: "PostShareStatsView",
      id: `Post:${POST_ID}`
    });

    optimisticShareStatStore.getState().bumpOptimisticQuote(POST_ID, 1);

    finalizeOptimisticQuotePublish(apolloCache, {
      __typename: "Post",
      id: POST_ID,
      operations,
      stats: { quotes: 1 }
    });

    expect(setPostShareStatsInCache).not.toHaveBeenCalled();
    expect(
      optimisticShareStatStore.getState().quoteDeltas[POST_ID]
    ).toBeUndefined();
  });

  it("finalizes repost publish with set only when cache is still at baseline", () => {
    const apolloCache = new InMemoryCache();
    apolloCache.writeFragment({
      data: {
        __typename: "Post",
        id: POST_ID,
        stats: {
          __typename: "PostStats",
          comments: 0,
          quotes: 0,
          reposts: 4
        }
      },
      fragment: POST_SHARE_STATS_VIEW_FRAGMENT,
      fragmentName: "PostShareStatsView",
      id: `Post:${POST_ID}`
    });

    optimisticShareStatStore.getState().bumpOptimisticRepost(POST_ID, 4);

    finalizeOptimisticRepostPublish(apolloCache, {
      __typename: "Post",
      id: POST_ID,
      operations,
      stats: { reposts: 4 }
    });

    expect(setPostShareStatsInCache).toHaveBeenCalledWith(
      apolloCache,
      POST_ID,
      { reposts: 5 }
    );
    expect(bumpPostShareStatInCache).not.toHaveBeenCalled();
    expect(
      optimisticShareStatStore.getState().repostDeltas[POST_ID]
    ).toBeUndefined();
  });
});
