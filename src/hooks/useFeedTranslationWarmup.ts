import { useEffect, useMemo, useRef } from "react";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { shouldTranslatePostContent } from "@/helpers/translate/detectPostContentLanguage";
import {
  isPostTranslationSkipped,
  prefetchPostTranslation,
  readCachedPostTranslation
} from "@/helpers/translate/postTranslationService";
import { warmFeedTranslations } from "@/helpers/translate/warmFeedTranslations";
import type { Locale } from "@/i18n/types";
import { isMainScrollIdle } from "@/store/non-persisted/scroll/useMainScrollIdleStore";

/**
 * First-screen posts (0..7) warm through `warmFeedTranslations`. Posts right
 * below the fold (8..23) get a free `cacheOnly` lookup against
 * `post_translations` so already-translated cards paint in the reader's
 * language the instant they scroll into view without billing new model calls.
 */
const FIRST_SCREEN_WARM_COUNT = 8;
const BELOW_FOLD_PREFETCH_LIMIT = 24;

const prefetchBelowFoldFeedTranslations = (
  contents: readonly string[],
  locale: Locale
): void => {
  const seen = new Set<string>();
  let translatableIndex = 0;

  for (const content of contents) {
    const trimmed = content.trim();

    if (!trimmed || seen.has(trimmed)) {
      continue;
    }

    seen.add(trimmed);

    if (!shouldTranslatePostContent(trimmed, locale)) {
      continue;
    }

    translatableIndex += 1;

    if (translatableIndex <= FIRST_SCREEN_WARM_COUNT) {
      continue;
    }

    if (translatableIndex > BELOW_FOLD_PREFETCH_LIMIT) {
      break;
    }

    if (
      readCachedPostTranslation(trimmed, locale) ||
      isPostTranslationSkipped(trimmed, locale)
    ) {
      continue;
    }

    void prefetchPostTranslation(trimmed, locale);
  }
};

interface UseFeedTranslationWarmupOptions<T extends { id: string }> {
  collectContents: (items: readonly T[]) => readonly string[];
  enabled?: boolean;
  feedLoading: boolean;
  initialBackfillPending?: boolean;
  items: readonly T[];
  locale: Locale;
}

const fingerprintFeedItems = <T extends { id: string }>(
  items: readonly T[]
): string => items.map((item) => item.id).join("\0");

const scheduleWarmWhenScrollIdle = (callback: () => void): (() => void) => {
  let cancelled = false;
  let timeoutId = 0;
  let cancelIdle: (() => void) | null = null;
  let removeVisibilityListener: (() => void) | null = null;

  const attempt = (): void => {
    if (cancelled) {
      return;
    }

    if (document.hidden) {
      const handleVisibilityChange = (): void => {
        if (document.hidden) {
          return;
        }

        removeVisibilityListener?.();
        removeVisibilityListener = null;
        attempt();
      };

      document.addEventListener("visibilitychange", handleVisibilityChange);
      removeVisibilityListener = () => {
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange
        );
      };
      return;
    }

    if (!isMainScrollIdle()) {
      timeoutId = window.setTimeout(attempt, 80);
      return;
    }

    callback();
  };

  // Warm as soon as the main thread is idle — no multi-second artificial wait.
  cancelIdle = scheduleIdle(attempt, {
    delayMs: 0,
    timeoutMs: 500
  });

  return () => {
    cancelled = true;
    cancelIdle?.();
    removeVisibilityListener?.();

    if (timeoutId) {
      window.clearTimeout(timeoutId);
    }
  };
};

const useFeedTranslationWarmup = <T extends { id: string }>({
  collectContents,
  enabled = true,
  feedLoading,
  initialBackfillPending = false,
  items,
  locale
}: UseFeedTranslationWarmupOptions<T>): void => {
  const initialPhaseCompleteRef = useRef(false);
  const warmupRunIdRef = useRef(0);
  const lastSilentFingerprintRef = useRef("");
  const lastProgressiveWarmFingerprintRef = useRef("");
  const feedLoadingRef = useRef(feedLoading);
  const initialBackfillPendingRef = useRef(initialBackfillPending);

  feedLoadingRef.current = feedLoading;
  initialBackfillPendingRef.current = initialBackfillPending;

  const itemFingerprint = useMemo(() => fingerprintFeedItems(items), [items]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    if (feedLoading) {
      initialPhaseCompleteRef.current = false;
      lastSilentFingerprintRef.current = "";
      lastProgressiveWarmFingerprintRef.current = "";
    }
  }, [enabled, feedLoading]);

  useEffect(() => {
    if (!enabled || initialPhaseCompleteRef.current || feedLoading) {
      return;
    }

    if (items.length === 0) {
      return;
    }

    if (itemFingerprint === lastProgressiveWarmFingerprintRef.current) {
      return;
    }

    lastProgressiveWarmFingerprintRef.current = itemFingerprint;
    const contents = collectContents(items);

    return scheduleWarmWhenScrollIdle(() => {
      void warmFeedTranslations(contents, locale);
      prefetchBelowFoldFeedTranslations(contents, locale);
    });
  }, [collectContents, enabled, feedLoading, itemFingerprint, items, locale]);

  useEffect(() => {
    if (!enabled || initialPhaseCompleteRef.current) {
      return;
    }

    if (feedLoading || initialBackfillPending) {
      return;
    }

    if (items.length === 0) {
      initialPhaseCompleteRef.current = true;
      lastSilentFingerprintRef.current = itemFingerprint;
      lastProgressiveWarmFingerprintRef.current = itemFingerprint;
      return;
    }

    initialPhaseCompleteRef.current = true;
    lastSilentFingerprintRef.current = itemFingerprint;
    lastProgressiveWarmFingerprintRef.current = itemFingerprint;

    const runId = warmupRunIdRef.current + 1;
    warmupRunIdRef.current = runId;
    const contents = collectContents(items);

    // First screen also waits for scroll idle: see the revert note in git log.
    // Starting the batch earlier measured inside LCP noise but never outside it.
    return scheduleWarmWhenScrollIdle(() => {
      prefetchBelowFoldFeedTranslations(contents, locale);
      void warmFeedTranslations(contents, locale).finally(() => {
        if (warmupRunIdRef.current !== runId) {
          return;
        }

        if (
          feedLoadingRef.current ||
          initialBackfillPendingRef.current ||
          !initialPhaseCompleteRef.current
        ) {
          return;
        }

        lastSilentFingerprintRef.current = itemFingerprint;
      });
    });
  }, [
    collectContents,
    enabled,
    feedLoading,
    initialBackfillPending,
    itemFingerprint,
    items,
    locale
  ]);

  useEffect(() => {
    if (!enabled || !initialPhaseCompleteRef.current) {
      return;
    }

    if (feedLoading || initialBackfillPending) {
      return;
    }

    if (itemFingerprint === lastSilentFingerprintRef.current) {
      return;
    }

    lastSilentFingerprintRef.current = itemFingerprint;
    const contents = collectContents(items);

    return scheduleWarmWhenScrollIdle(() => {
      void warmFeedTranslations(contents, locale);
      prefetchBelowFoldFeedTranslations(contents, locale);
    });
  }, [
    collectContents,
    enabled,
    feedLoading,
    initialBackfillPending,
    itemFingerprint,
    items,
    locale
  ]);
};

export default useFeedTranslationWarmup;
