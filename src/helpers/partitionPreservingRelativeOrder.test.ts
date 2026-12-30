import { describe, expect, it } from "vitest";
import { partitionPreservingRelativeOrder } from "@/helpers/partitionPreservingRelativeOrder";

describe("partitionPreservingRelativeOrder", () => {
  it("moves suppressed rows to the end and keeps everyone else in order", () => {
    const items = ["a", "b", "c", "d"];

    expect(
      partitionPreservingRelativeOrder(
        items,
        (item) => item === "b" || item === "d"
      )
    ).toEqual(["a", "c", "b", "d"]);
  });

  it("returns the same list when nothing is suppressed", () => {
    const items = ["a", "b"];

    expect(partitionPreservingRelativeOrder(items, () => false)).toBe(items);
  });
});
