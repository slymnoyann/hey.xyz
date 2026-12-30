import { describe, expect, it } from "vitest";
import { MAX_BACKFILL_ATTEMPTS_PER_CYCLE } from "@/data/feedUnderflowBackfill";
import { shouldAttemptFeedUnderflowBackfill } from "@/helpers/feedUnderflowBackfill";

describe("shouldAttemptFeedUnderflowBackfill", () => {
  const baseInput = {
    consecutiveStalledAttempts: 0,
    enabled: true,
    hasMoreRaw: true,
    isFetchingMore: false,
    isLoading: false,
    visibleCount: 5
  };

  it("requests backfill when visible items are below the minimum", () => {
    expect(shouldAttemptFeedUnderflowBackfill(baseInput)).toBe(true);
  });

  it("stops when enough visible items are present", () => {
    expect(
      shouldAttemptFeedUnderflowBackfill({
        ...baseInput,
        visibleCount: 18
      })
    ).toBe(false);
  });

  it("stops when the raw feed has no more pages", () => {
    expect(
      shouldAttemptFeedUnderflowBackfill({
        ...baseInput,
        hasMoreRaw: false
      })
    ).toBe(false);
  });

  it("stops after consecutive stalled attempts", () => {
    expect(
      shouldAttemptFeedUnderflowBackfill({
        ...baseInput,
        consecutiveStalledAttempts: MAX_BACKFILL_ATTEMPTS_PER_CYCLE
      })
    ).toBe(false);
  });

  it("does not run while loading or fetching more", () => {
    expect(
      shouldAttemptFeedUnderflowBackfill({
        ...baseInput,
        isLoading: true
      })
    ).toBe(false);

    expect(
      shouldAttemptFeedUnderflowBackfill({
        ...baseInput,
        isFetchingMore: true
      })
    ).toBe(false);
  });
});
