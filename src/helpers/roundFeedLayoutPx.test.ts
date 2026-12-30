import { describe, expect, it } from "vitest";
import { roundFeedLayoutPx } from "@/helpers/roundFeedLayoutPx";

describe("roundFeedLayoutPx", () => {
  it("rounds fractional pixel values", () => {
    expect(roundFeedLayoutPx(312.45)).toBe(312);
    expect(roundFeedLayoutPx(312.6)).toBe(313);
  });

  it("returns 0 for non-finite values", () => {
    expect(roundFeedLayoutPx(Number.NaN)).toBe(0);
    expect(roundFeedLayoutPx(Number.POSITIVE_INFINITY)).toBe(0);
  });
});
