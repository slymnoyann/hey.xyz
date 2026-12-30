import {
  MAX_BACKFILL_ATTEMPTS_PER_CYCLE,
  MIN_VISIBLE_FEED_ITEMS
} from "@/data/feedUnderflowBackfill";

interface FeedUnderflowBackfillInput {
  consecutiveStalledAttempts: number;
  enabled: boolean;
  hasMoreRaw: boolean;
  isFetchingMore: boolean;
  isLoading: boolean;
  visibleCount: number;
}

export const shouldAttemptFeedUnderflowBackfill = (
  input: FeedUnderflowBackfillInput
): boolean => {
  if (!input.enabled || input.isLoading || input.isFetchingMore) {
    return false;
  }

  if (input.visibleCount >= MIN_VISIBLE_FEED_ITEMS || !input.hasMoreRaw) {
    return false;
  }

  if (input.consecutiveStalledAttempts >= MAX_BACKFILL_ATTEMPTS_PER_CYCLE) {
    return false;
  }

  return true;
};
