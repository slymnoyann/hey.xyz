import { describe, expect, it } from "vitest";
import { detectFeedListAppend } from "@/helpers/feedListAppend";

const ids = (count: number, prefix = "id"): { id: string }[] =>
  Array.from({ length: count }, (_, index) => ({ id: `${prefix}-${index}` }));

describe("detectFeedListAppend", () => {
  it("returns true for a single-item append", () => {
    const prev = ids(3);
    const next = [...prev, { id: "tail" }];

    expect(detectFeedListAppend(prev, next)).toEqual({
      appendedCount: 1,
      isAppend: true
    });
  });

  it("returns true for multi-item append", () => {
    const prev = ids(4);
    const next = [...prev, { id: "a" }, { id: "b" }];

    expect(detectFeedListAppend(prev, next)).toEqual({
      appendedCount: 2,
      isAppend: true
    });
  });

  it("returns false for prepend-only refresh", () => {
    const prev = ids(3);
    const next = [{ id: "head" }, ...prev];

    expect(detectFeedListAppend(prev, next)).toEqual({
      appendedCount: 0,
      isAppend: false
    });
  });

  it("returns false for full list replace", () => {
    const prev = ids(3);
    const next = ids(3, "other");

    expect(detectFeedListAppend(prev, next)).toEqual({
      appendedCount: 0,
      isAppend: false
    });
  });

  it("returns false when prefix order breaks", () => {
    const prev = ids(3);
    const next = [prev[0], { id: "mid" }, prev[2], { id: "tail" }];

    expect(detectFeedListAppend(prev, next)).toEqual({
      appendedCount: 0,
      isAppend: false
    });
  });

  it("returns false when length shrinks", () => {
    const prev = ids(4);
    const next = ids(2);

    expect(detectFeedListAppend(prev, next)).toEqual({
      appendedCount: 0,
      isAppend: false
    });
  });
});
