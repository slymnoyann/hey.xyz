import { useCallback, useEffect, useRef } from "react";
import { shouldAttemptFeedUnderflowBackfill } from "@/helpers/feedUnderflowBackfill";

interface UseFeedUnderflowBackfillOptions {
  enabled: boolean;
  fetchNextPage: () => Promise<void>;
  hasMoreRaw: boolean;
  isActive?: boolean;
  isFetchingMore: boolean;
  isLoading: boolean;
  rawCount: number;
  visibleCount: number;
}

interface UseFeedUnderflowBackfillResult {
  isUnderflowNeeded: boolean;
  resetBackfillAttempts: () => void;
}

const useFeedUnderflowBackfill = ({
  enabled,
  fetchNextPage,
  hasMoreRaw,
  isActive = true,
  isFetchingMore,
  isLoading,
  rawCount,
  visibleCount
}: UseFeedUnderflowBackfillOptions): UseFeedUnderflowBackfillResult => {
  const consecutiveStalledAttemptsRef = useRef(0);
  const previousRawCountRef = useRef(rawCount);
  const previousVisibleCountRef = useRef(visibleCount);
  const fetchNextPageRef = useRef(fetchNextPage);

  fetchNextPageRef.current = fetchNextPage;

  const resetBackfillAttempts = useCallback(() => {
    consecutiveStalledAttemptsRef.current = 0;
  }, []);

  const isUnderflowNeeded = shouldAttemptFeedUnderflowBackfill({
    consecutiveStalledAttempts: consecutiveStalledAttemptsRef.current,
    enabled,
    hasMoreRaw,
    isFetchingMore: false,
    isLoading: false,
    visibleCount
  });

  useEffect(() => {
    if (rawCount > previousRawCountRef.current) {
      consecutiveStalledAttemptsRef.current = 0;
    }

    if (visibleCount > previousVisibleCountRef.current) {
      consecutiveStalledAttemptsRef.current = 0;
    }

    previousRawCountRef.current = rawCount;
    previousVisibleCountRef.current = visibleCount;
  }, [rawCount, visibleCount]);

  useEffect(() => {
    if (!isActive) {
      return;
    }

    resetBackfillAttempts();
  }, [isActive, resetBackfillAttempts]);

  useEffect(() => {
    if (
      !shouldAttemptFeedUnderflowBackfill({
        consecutiveStalledAttempts: consecutiveStalledAttemptsRef.current,
        enabled,
        hasMoreRaw,
        isFetchingMore,
        isLoading,
        visibleCount
      })
    ) {
      return;
    }

    consecutiveStalledAttemptsRef.current += 1;

    void fetchNextPageRef.current();
  }, [enabled, hasMoreRaw, isFetchingMore, isLoading, rawCount, visibleCount]);

  return { isUnderflowNeeded, resetBackfillAttempts };
};

export default useFeedUnderflowBackfill;
