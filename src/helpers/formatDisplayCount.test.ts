import { describe, expect, it } from "vitest";
import {
  formatDisplayCount,
  formatDisplayCountFull
} from "@/helpers/formatDisplayCount";

describe("formatDisplayCount", () => {
  it("uses k for thousands in every language", () => {
    expect(formatDisplayCount(2200)).toBe("2.2K");
    expect(formatDisplayCount(2000)).toBe("2K");
    expect(formatDisplayCount(999)).toBe("999");
    expect(formatDisplayCount(12_400)).toBe("12K");
    expect(formatDisplayCount(1_240_000)).toBe("1.2M");
  });

  it("never uses the letter B", () => {
    expect(formatDisplayCount(2_200_000_000)).not.toContain("B");
    expect(formatDisplayCount(2_200_000_000)).toBe("2200M");
    expect(formatDisplayCountFull(2200)).not.toContain("B");
  });
});
