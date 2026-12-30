import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import {
  raiseObservedPostCommentFloor,
  resetObservedPostCommentFloorsForTests,
  setObservedPostCommentFloor
} from "@/helpers/observedPostCommentFloor";
import { optimisticShareStatStore } from "@/store/non-persisted/post/useOptimisticShareStatStore";
import { usePostShareStats } from "./usePostShareStats";

const makePost = (
  id: string,
  comments: number,
  hasCommented?: { onChain?: boolean; optimistic?: boolean }
) => ({
  id,
  operations: hasCommented
    ? {
        hasCommented: {
          onChain: Boolean(hasCommented.onChain),
          optimistic: Boolean(hasCommented.optimistic)
        }
      }
    : undefined,
  stats: {
    bookmarks: 0,
    collects: 0,
    comments,
    downvotes: 0,
    quotes: 0,
    reposts: 0,
    tips: 0,
    upvotes: 0
  }
});

const readShareStats = (
  post: ReturnType<typeof makePost>
): ReturnType<typeof usePostShareStats> => {
  let captured: ReturnType<typeof usePostShareStats> | null = null;

  const Probe = () => {
    captured = usePostShareStats(post);
    return null;
  };

  renderToStaticMarkup(createElement(Probe));

  if (!captured) {
    throw new Error("usePostShareStats did not run");
  }

  return captured;
};

describe("usePostShareStats comment count reconciliation", () => {
  beforeEach(() => {
    resetObservedPostCommentFloorsForTests();
    optimisticShareStatStore.getState().clearOptimisticComment("post-1");
  });

  it("floors lagging 0 comment count to 1 when viewer hasCommented", () => {
    const result = readShareStats(makePost("post-1", 0, { onChain: true }));

    expect(result.comments).toBe(1);
  });

  it("uses observed visible comment floor when server aggregate lags", () => {
    expect(readShareStats(makePost("post-1", 0)).comments).toBe(0);

    raiseObservedPostCommentFloor("post-1", 3);

    expect(readShareStats(makePost("post-1", 0)).comments).toBe(3);
  });

  it("keeps higher server aggregate over lower observed floor", () => {
    setObservedPostCommentFloor("post-1", 2);

    expect(readShareStats(makePost("post-1", 7)).comments).toBe(7);
  });

  it("does not double-count optimistic comment once observed floor reflects it", () => {
    setObservedPostCommentFloor("post-1", 2);
    optimisticShareStatStore.getState().bumpOptimisticComment("post-1", 0);

    // Server (0) + optimistic (1) = 1, observed floor = 2 -> max is 2
    expect(readShareStats(makePost("post-1", 0)).comments).toBe(2);

    // Once the new comment lands in the visible comment list, floor becomes 3
    setObservedPostCommentFloor("post-1", 3);

    expect(readShareStats(makePost("post-1", 0)).comments).toBe(3);
  });
});
