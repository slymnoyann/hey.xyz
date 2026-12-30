import { describe, expect, it } from "vitest";
import { detectFeedListPrepend } from "@/helpers/feedListPrepend";

const ids = (count: number, prefix = "id"): { id: string }[] =>
  Array.from({ length: count }, (_, index) => ({ id: `${prefix}-${index}` }));

describe("detectFeedListPrepend", () => {
  it("returns true for a single-item prepend", () => {
    const prev = ids(3);
    const next = [{ id: "new" }, ...prev];

    expect(detectFeedListPrepend(prev, next)).toEqual({
      isPrepend: true,
      prependedCount: 1
    });
  });

  it("returns true for multi-item prepend", () => {
    const prev = ids(4);
    const next = [{ id: "a" }, { id: "b" }, ...prev];

    expect(detectFeedListPrepend(prev, next)).toEqual({
      isPrepend: true,
      prependedCount: 2
    });
  });

  it("returns false for append-only load more", () => {
    const prev = ids(3);
    const next = [...prev, { id: "tail" }];

    expect(detectFeedListPrepend(prev, next)).toEqual({
      isPrepend: false,
      prependedCount: 0
    });
  });

  it("returns false for full list replace", () => {
    const prev = ids(3);
    const next = ids(3, "other");

    expect(detectFeedListPrepend(prev, next)).toEqual({
      isPrepend: false,
      prependedCount: 0
    });
  });

  it("returns false when head changes but suffix order breaks", () => {
    const prev = ids(3);
    const next = [{ id: "new" }, prev[2], prev[0], prev[1]];

    expect(detectFeedListPrepend(prev, next)).toEqual({
      isPrepend: false,
      prependedCount: 0
    });
  });

  it("returns false when head is unchanged despite length growth", () => {
    const prev = ids(2);
    const next = [prev[0], { id: "mid" }, prev[1]];

    expect(detectFeedListPrepend(prev, next)).toEqual({
      isPrepend: false,
      prependedCount: 0
    });
  });

  it("validates suffix order on a large list", () => {
    const prev = ids(500);
    const next = [{ id: "head-new" }, ...prev];

    expect(detectFeedListPrepend(prev, next)).toEqual({
      isPrepend: true,
      prependedCount: 1
    });
  });
});
