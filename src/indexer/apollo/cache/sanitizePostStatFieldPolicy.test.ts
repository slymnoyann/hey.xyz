import { describe, expect, it } from "vitest";
import sanitizePostStatFieldPolicy from "@/indexer/apollo/cache/sanitizePostStatFieldPolicy";

describe("sanitizePostStatFieldPolicy", () => {
  const read = sanitizePostStatFieldPolicy.read as (
    value: number | null | undefined
  ) => number | undefined;

  it("returns undefined for missing values so Apollo keeps a cache miss", () => {
    expect(read(undefined)).toBeUndefined();
    expect(read(null)).toBeUndefined();
  });

  it("keeps legitimate zero counts", () => {
    expect(read(0)).toBe(0);
  });

  it("sanitizes finite positive counts", () => {
    expect(read(12)).toBe(12);
  });
});
