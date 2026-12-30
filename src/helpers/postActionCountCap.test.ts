import { describe, expect, it } from "vitest";
import {
  formatPostActionDisplayCount,
  formatPostActionDisplayCountFull,
  isPostActionCountCapped,
  POST_ACTION_COUNT_CAPPED_LABEL,
  POST_ACTION_COUNT_DISPLAY_CAP,
  resolveCappedPostActionCount
} from "@/helpers/postActionCountCap";

describe("postActionCountCap", () => {
  it("caps at 1000", () => {
    expect(POST_ACTION_COUNT_DISPLAY_CAP).toBe(1000);
    expect(isPostActionCountCapped(999)).toBe(false);
    expect(isPostActionCountCapped(1000)).toBe(true);
    expect(isPostActionCountCapped(5000)).toBe(true);
    expect(resolveCappedPostActionCount(2500)).toBe(1000);
  });

  it("formats capped action counts as +1k", () => {
    expect(formatPostActionDisplayCount(1000)).toBe(
      POST_ACTION_COUNT_CAPPED_LABEL
    );
    expect(formatPostActionDisplayCount(9999)).toBe(
      POST_ACTION_COUNT_CAPPED_LABEL
    );
    expect(formatPostActionDisplayCountFull(1500)).toBe(
      POST_ACTION_COUNT_CAPPED_LABEL
    );
  });

  it("keeps exact counts below the cap", () => {
    expect(formatPostActionDisplayCount(42)).toBe("42");
    expect(formatPostActionDisplayCountFull(42)).toBe("42");
  });
});
