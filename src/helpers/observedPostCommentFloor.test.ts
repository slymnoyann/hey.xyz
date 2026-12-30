import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getObservedPostCommentFloor,
  getObservedPostCommentFloorRevision,
  raiseObservedPostCommentFloor,
  resetObservedPostCommentFloorsForTests,
  setObservedPostCommentFloor,
  subscribeObservedPostCommentFloor
} from "./observedPostCommentFloor";
import { reconcileCommentCountWithStatus } from "./sanitizePostStatCount";

describe("observedPostCommentFloor", () => {
  beforeEach(() => {
    resetObservedPostCommentFloorsForTests();
  });

  it("raises floor monotonically without lowering an already higher floor", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeObservedPostCommentFloor(listener);

    raiseObservedPostCommentFloor("post-1", 3);
    expect(getObservedPostCommentFloor("post-1")).toBe(3);
    expect(listener).toHaveBeenCalledTimes(1);

    raiseObservedPostCommentFloor("post-1", 1);
    expect(getObservedPostCommentFloor("post-1")).toBe(3);
    expect(listener).toHaveBeenCalledTimes(1);

    raiseObservedPostCommentFloor("post-1", 5);
    expect(getObservedPostCommentFloor("post-1")).toBe(5);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
  });

  it("sets authoritative floor and clears when count drops to 0", () => {
    const startRev = getObservedPostCommentFloorRevision();

    setObservedPostCommentFloor("post-2", 4);
    expect(getObservedPostCommentFloor("post-2")).toBe(4);
    expect(getObservedPostCommentFloorRevision()).toBe(startRev + 1);

    // No-op when unchanged
    setObservedPostCommentFloor("post-2", 4);
    expect(getObservedPostCommentFloorRevision()).toBe(startRev + 1);

    // Lowers when comment deleted
    setObservedPostCommentFloor("post-2", 2);
    expect(getObservedPostCommentFloor("post-2")).toBe(2);

    setObservedPostCommentFloor("post-2", 0);
    expect(getObservedPostCommentFloor("post-2")).toBe(0);
  });

  it("ignores empty, pending, and invalid counts", () => {
    raiseObservedPostCommentFloor("pending:123", 5);
    raiseObservedPostCommentFloor("", 5);
    raiseObservedPostCommentFloor("post-3", -1);
    raiseObservedPostCommentFloor("post-3", 0);

    expect(getObservedPostCommentFloor("pending:123")).toBe(0);
    expect(getObservedPostCommentFloor("post-3")).toBe(0);
  });
});

describe("reconcileCommentCountWithStatus", () => {
  it("floors comment count to 1 when viewer hasCommented is true", () => {
    expect(reconcileCommentCountWithStatus(0, true)).toBe(1);
    expect(reconcileCommentCountWithStatus(null, true)).toBe(1);
    expect(reconcileCommentCountWithStatus(-1, true)).toBe(1);
    expect(reconcileCommentCountWithStatus(3, true)).toBe(3);
  });

  it("keeps 0 when viewer has not commented", () => {
    expect(reconcileCommentCountWithStatus(0, false)).toBe(0);
    expect(reconcileCommentCountWithStatus(undefined, false)).toBe(0);
  });
});
