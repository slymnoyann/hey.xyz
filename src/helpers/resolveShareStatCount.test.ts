import { describe, expect, it } from "vitest";
import { resolveShareStatCount } from "@/helpers/resolveShareStatCount";

describe("resolveShareStatCount", () => {
  it("prefers a lower cached count over inflated embedded stats", () => {
    expect(resolveShareStatCount(10, 5)).toBe(5);
  });

  it("prefers a higher cached count when indexer under-reports", () => {
    expect(resolveShareStatCount(3, 7)).toBe(7);
  });

  it("falls back to embedded when cache is empty", () => {
    expect(resolveShareStatCount(4, undefined)).toBe(4);
  });
});
