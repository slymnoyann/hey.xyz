import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useFeedActive } from "@/components/Shared/Post/feedActiveContext";
import { useFeedTranslatePostId } from "@/components/Shared/Post/feedTranslateScopeContext";
import { useFeedPostVisibility } from "@/components/Shared/Post/feedVisiblePostIdsContext";
import { isCrawler } from "@/helpers/isCrawler";
import {
  detectPostContentLanguage,
  hasTranslatableText,
  isSameAsOriginalContent,
  shouldTranslatePostContent
} from "@/helpers/translate/detectPostContentLanguage";
import {
  cancelPostTranslationPrefetch,
  classifyTranslationError,
  getTranslationThrottleRemainingMs,
  isPostTranslationSkipped,
  prefetchPostTranslation,
  readCachedPostTranslation,
  readCachedPostTranslationSourceLocale,
  requestPostTranslation,
  subscribePostTranslationCache,
  type TranslationErrorKind
} from "@/helpers/translate/postTranslationService";
import { isPreferredContentLanguage } from "@/helpers/translate/preferredContentLanguages";
import { triggerManualPostTranslation } from "@/helpers/translate/triggerManualPostTranslation";
import type { Locale } from "@/i18n/types";
import {
  postManualTranslationStore,
  usePostManualTranslationContent,
  usePostManualTranslationPending,
  usePostManualTranslationRequestVersion,
  usePostShowOriginal
} from "@/store/non-persisted/post/usePostManualTranslationStore";
import { useMainScrollIdleWhen } from "@/store/non-persisted/scroll/useMainScrollIdleStore";
import {
  isSourceLanguageSkipped,
  useTranslationPreferences
} from "@/store/persisted/useTranslationPreferencesStore";

const MAX_TRANSLATION_RETRIES = 1;
const RETRY_DELAY_MS = 200;
const TRANSLATION_VISIBLE_TIMEOUT_MS = 30_000;

interface UseTranslatedPostContentOptions {
  content: string;
  /**
   * First ~200 characters of the post this one replies to or quotes. A one-line
   * reply ("yep", "sounds like a W to me") only has a meaning next to it.
   */
  context?: string | null;
  enabled?: boolean;
  immediate?: boolean;
  locale: Locale;
  postId: string;
}

const useTranslatedPostContent = ({
  content,
  context = null,
  enabled = true,
  immediate = false,
  locale,
  postId
}: UseTranslatedPostContentOptions) => {
  const feedActive = useFeedActive();
  // A cached skip verdict means a previous run already established the content
  // is in the reader's language, so it must never be requested again.
  const isTranslationSkipped = isPostTranslationSkipped(content, locale);
  // Only translation-eligible posts care about scroll idleness; skipping the
  // subscription for same-language posts keeps idle flips from re-rendering
  // the entire feed.
  const isMainScrollIdleState = useMainScrollIdleWhen(
    enabled &&
      !immediate &&
      !isTranslationSkipped &&
      shouldTranslatePostContent(content, locale)
  );
  const feedTranslatePostId = useFeedTranslatePostId();
  const { isFeedScopedPost, isPostNearViewport, isPostVisible } =
    useFeedPostVisibility(postId, feedTranslatePostId);
  const { autoTranslate, neverTranslateFrom, skipKnownLanguages } =
    useTranslationPreferences();
  const manualTranslationRequestVersion =
    usePostManualTranslationRequestVersion(postId);
  const manualTranslationContent = usePostManualTranslationContent(postId);
  const isManualTranslationPending = usePostManualTranslationPending(postId);
  const isManualTranslationRequested = manualTranslationRequestVersion > 0;
  const showOriginal = usePostShowOriginal(postId);
  const setShowOriginal = useCallback(
    (nextShowOriginal: boolean) => {
      postManualTranslationStore
        .getState()
        .setShowOriginal(postId, nextShowOriginal);
    },
    [postId]
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const [translatedContent, setTranslatedContent] = useState<string | null>(
    () => {
      const cachedSource = readCachedPostTranslationSourceLocale(
        content,
        locale
      );

      if (cachedSource === locale) {
        return null;
      }

      const cached = readCachedPostTranslation(content, locale);

      if (cached && !isSameAsOriginalContent(cached, content)) {
        return cached;
      }

      return null;
    }
  );
  const [sourceLocale, setSourceLocale] = useState<string | null>(() =>
    readCachedPostTranslationSourceLocale(content, locale)
  );
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationFailed, setTranslationFailed] = useState(false);
  const [translationErrorKind, setTranslationErrorKind] =
    useState<TranslationErrorKind | null>(null);
  const [translationUnchanged, setTranslationUnchanged] = useState(
    () => readCachedPostTranslationSourceLocale(content, locale) === locale
  );
  const [retryToken, setRetryToken] = useState(0);
  const requestVersionRef = useRef(0);
  const attemptRef = useRef(0);
  /** Set by the reader's own retry, so it is never skipped as a known failure. */
  const manualRetryRef = useRef(false);
  const shouldFetchRef = useRef(false);
  const requestImmediateRef = useRef(false);

  const shouldTranslate =
    enabled && shouldTranslatePostContent(content, locale);
  const detectedSourceLocale = useMemo(
    () => detectPostContentLanguage(content),
    [content]
  );
  /**
   * Languages the reader already reads can be skipped, but only when they ask:
   * the preference is off by default so "auto translate is on" means every
   * language. The manual translate row stays either way.
   */
  const isKnownSourceLanguage =
    skipKnownLanguages && isPreferredContentLanguage(detectedSourceLocale);
  /**
   * Content-only verdict, deliberately ignoring `enabled`. Bios enable
   * translation late (an idle timer in `AccountBioTranslatedMarkup`), so the
   * gate above is false on the first paint even though the row will be needed —
   * which made the row appear ~800ms later and shove the bio (and every row
   * under it) down. This one is synchronous, so the slot can be reserved from
   * the first render.
   */
  const isContentTranslatable = hasTranslatableText(content);
  const needsTranslationRow = shouldTranslatePostContent(content, locale);
  /**
   * Only a post that is actually on screen is worth a provider call. The margin
   * before it reaches the viewport is handled by the cache-only prefetch below,
   * which cannot bill for anything.
   */
  const shouldFetch =
    shouldTranslate &&
    !isTranslationSkipped &&
    feedActive &&
    isPostVisible &&
    autoTranslate &&
    !isKnownSourceLanguage &&
    !(
      neverTranslateFrom !== null && detectedSourceLocale === neverTranslateFrom
    ) &&
    (immediate || isMainScrollIdleState);

  /**
   * The translate row is a fixed 16px slot above the body, so once it paints it
   * must never leave the layout: unmounting it reflows every line below the post
   * while the reader is looking at it, which is the jump this latch removes.
   *
   * The gate below cannot be read live because its inputs are all momentary:
   * `isMainScrollIdleState` flips on every scroll, `isPostNearViewport` flips as
   * the feed virtualizes, and the request flags clear as a translation settles. Any
   * of those turning false used to unmount the row (and with it the "translated
   * from X" caption the reader had just been shown). Eligibility is therefore
   * latched per post/content/locale, and only a different post, an edited body,
   * or a locale switch re-opens the decision.
   */
  const controlKey = `${postId}\u0000${locale}\u0000${content}`;
  const [latchedControlKey, setLatchedControlKey] = useState<string | null>(
    // Both verdicts this can reach on the first render are settled facts about
    // the content ("needs translating" / "already in your language"), so the
    // slot is reserved before paint instead of being added by an effect one
    // frame later — an effect-set latch is exactly the jump being removed.
    () =>
      needsTranslationRow || (isContentTranslatable && isTranslationSkipped)
        ? controlKey
        : null
  );
  const isControlLatched = latchedControlKey === controlKey;
  const isControlEligible =
    needsTranslationRow ||
    (isContentTranslatable && isTranslationSkipped) ||
    (shouldTranslate && shouldFetch) ||
    translationFailed ||
    translationUnchanged ||
    isManualTranslationRequested ||
    Boolean(translatedContent);

  useEffect(() => {
    if (isControlLatched || !isControlEligible) {
      return;
    }

    setLatchedControlKey(controlKey);
  }, [controlKey, isControlEligible, isControlLatched]);

  const requestImmediate = immediate;

  shouldFetchRef.current = shouldFetch;
  requestImmediateRef.current = requestImmediate;

  /**
   * Warms the cache for a post that is close but not on screen yet.
   *
   * The request is `cacheOnly`, so it can only return a row another reader
   * already paid for — model cost stays at zero, and the swap to translated text
   * happens before the post is visible instead of 1.7-3.6s after.
   */
  const isPrefetchZone =
    isFeedScopedPost && isPostNearViewport && !isPostVisible;

  useEffect(() => {
    if (
      !isPrefetchZone ||
      !shouldTranslate ||
      !feedActive ||
      isTranslationSkipped ||
      !autoTranslate ||
      isKnownSourceLanguage ||
      isCrawler()
    ) {
      return;
    }

    let isCancelled = false;

    void prefetchPostTranslation(content, locale).then((isAvailable) => {
      if (!isAvailable || isCancelled) {
        return;
      }

      const cached = readCachedPostTranslation(content, locale);

      if (!cached || isSameAsOriginalContent(cached, content)) {
        return;
      }

      setTranslatedContent(cached);
      setSourceLocale(readCachedPostTranslationSourceLocale(content, locale));
      setIsTranslating(false);
    });

    return () => {
      isCancelled = true;
      cancelPostTranslationPrefetch(content, locale);
    };
  }, [
    autoTranslate,
    content,
    feedActive,
    isKnownSourceLanguage,
    isPrefetchZone,
    isTranslationSkipped,
    locale,
    shouldTranslate
  ]);

  useEffect(() => {
    if (!isManualTranslationRequested) {
      return;
    }

    setShowOriginal(false);

    if (
      manualTranslationContent &&
      !isSameAsOriginalContent(manualTranslationContent, content)
    ) {
      setTranslatedContent(manualTranslationContent);
      setSourceLocale(readCachedPostTranslationSourceLocale(content, locale));
      setIsTranslating(false);
      setTranslationFailed(false);
      setTranslationErrorKind(null);
      return;
    }

    const cached = readCachedPostTranslation(content, locale);

    if (cached && !isSameAsOriginalContent(cached, content)) {
      setTranslatedContent(cached);
      setSourceLocale(readCachedPostTranslationSourceLocale(content, locale));
      setIsTranslating(false);
      setTranslationFailed(false);
      setTranslationErrorKind(null);
      return;
    }

    setIsTranslating(isManualTranslationPending);
  }, [
    content,
    isManualTranslationPending,
    isManualTranslationRequested,
    locale,
    manualTranslationContent,
    manualTranslationRequestVersion
  ]);

  useLayoutEffect(() => {
    if (!shouldFetch || translatedContent) {
      return;
    }

    const cached = readCachedPostTranslation(content, locale);

    if (cached && !isSameAsOriginalContent(cached, content)) {
      setTranslatedContent(cached);
      setSourceLocale(readCachedPostTranslationSourceLocale(content, locale));
      setIsTranslating(false);
    }
  }, [content, locale, shouldFetch, translatedContent]);

  useEffect(() => {
    requestVersionRef.current += 1;
    attemptRef.current = 0;
    setTranslatedContent(() => {
      const cachedSource = readCachedPostTranslationSourceLocale(
        content,
        locale
      );

      if (isSourceLanguageSkipped(cachedSource)) {
        return null;
      }

      const cached = readCachedPostTranslation(content, locale);

      if (cached && !isSameAsOriginalContent(cached, content)) {
        return cached;
      }

      return null;
    });
    setSourceLocale(readCachedPostTranslationSourceLocale(content, locale));
    setShowOriginal(false);
    setIsTranslating(false);
    setTranslationFailed(false);
    setTranslationErrorKind(null);
    setTranslationUnchanged(
      isPostTranslationSkipped(content, locale) &&
        readCachedPostTranslationSourceLocale(content, locale) === locale
    );
    setRetryToken(0);
  }, [
    content,
    locale,
    neverTranslateFrom,
    postId,
    setShowOriginal,
    skipKnownLanguages
  ]);

  // Event-driven cache sync: wakes immediately when IndexedDB finishes cold
  // hydration or when warmup, prefetch, or another card writes a translation
  // for this content — zero requestAnimationFrame polling.
  useEffect(() => {
    if (!isContentTranslatable || translatedContent) {
      return;
    }

    const syncFromCache = () => {
      const cachedSource = readCachedPostTranslationSourceLocale(
        content,
        locale
      );

      if (cachedSource === locale) {
        setTranslatedContent(null);
        setSourceLocale(locale);
        setTranslationUnchanged(true);
        setIsTranslating(false);
        setTranslationFailed(false);
        setTranslationErrorKind(null);
        return;
      }

      if (isSourceLanguageSkipped(cachedSource)) {
        return;
      }

      const cached = readCachedPostTranslation(content, locale);

      if (!cached || isSameAsOriginalContent(cached, content)) {
        return;
      }

      setTranslatedContent(cached);
      setSourceLocale(cachedSource);
      setIsTranslating(false);
      setTranslationFailed(false);
      setTranslationErrorKind(null);
    };

    syncFromCache();

    return subscribePostTranslationCache(content, locale, syncFromCache);
  }, [content, isContentTranslatable, locale, translatedContent]);

  // Automatically recover transient offline / rate-limit errors once the
  // network or throttle window clears so cards never stay stuck on an error.
  useEffect(() => {
    if (!translationFailed || !shouldFetch || translatedContent) {
      return;
    }

    if (translationErrorKind === "offline") {
      const handleOnline = () => {
        attemptRef.current = 0;
        setTranslationFailed(false);
        setTranslationErrorKind(null);
        setRetryToken((value) => value + 1);
      };

      window.addEventListener("online", handleOnline);
      return () => {
        window.removeEventListener("online", handleOnline);
      };
    }

    if (translationErrorKind === "rate-limited") {
      const delayMs = Math.max(
        1_500,
        getTranslationThrottleRemainingMs() + 250
      );
      const timerId = window.setTimeout(() => {
        attemptRef.current = 0;
        setTranslationFailed(false);
        setTranslationErrorKind(null);
        setRetryToken((value) => value + 1);
      }, delayMs);

      return () => {
        window.clearTimeout(timerId);
      };
    }
  }, [shouldFetch, translatedContent, translationErrorKind, translationFailed]);

  useEffect(() => {
    // A crawler indexes what people wrote, in the language they wrote it in.
    if (!shouldFetch || isCrawler()) {
      setIsTranslating(false);
      return;
    }

    const cachedSource = readCachedPostTranslationSourceLocale(content, locale);

    if (cachedSource === locale) {
      setTranslatedContent(null);
      setSourceLocale(locale);
      setTranslationUnchanged(true);
      setIsTranslating(false);
      setTranslationFailed(false);
      setTranslationErrorKind(null);
      return;
    }

    const cached = readCachedPostTranslation(content, locale);

    if (cached && !isSameAsOriginalContent(cached, content)) {
      setTranslatedContent(cached);
      setSourceLocale(cachedSource);
      setIsTranslating(false);
      setTranslationFailed(false);
      setTranslationErrorKind(null);
      return;
    }

    const requestVersion = requestVersionRef.current + 1;
    let cancelled = false;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;

    const applyCachedTranslation = (): boolean => {
      const nextCached = readCachedPostTranslation(content, locale);
      const nextSource = readCachedPostTranslationSourceLocale(content, locale);

      if (nextSource === locale) {
        setTranslatedContent(null);
        setSourceLocale(locale);
        setTranslationUnchanged(true);
        setIsTranslating(false);
        setTranslationFailed(false);
        setTranslationErrorKind(null);
        return true;
      }

      if (!nextCached || isSameAsOriginalContent(nextCached, content)) {
        return false;
      }

      setTranslatedContent(nextCached);
      setSourceLocale(nextSource);
      setIsTranslating(false);
      setTranslationFailed(false);
      setTranslationErrorKind(null);
      return true;
    };

    const clearTranslatingState = () => {
      if (applyCachedTranslation()) {
        return;
      }

      setIsTranslating(false);
    };

    const failTranslation = (errorKind: TranslationErrorKind = "failed") => {
      clearTranslatingState();

      if (!translatedContent && !readCachedPostTranslation(content, locale)) {
        setTranslationFailed(true);
        setTranslationErrorKind(errorKind);
      }
    };

    const scheduleRetry = (errorKind: TranslationErrorKind) => {
      if (cancelled || !shouldFetchRef.current) {
        clearTranslatingState();
        return;
      }

      if (attemptRef.current >= MAX_TRANSLATION_RETRIES) {
        failTranslation(errorKind);
        return;
      }

      retryTimeout = setTimeout(() => {
        if (cancelled || !shouldFetchRef.current) {
          clearTranslatingState();
          return;
        }

        setRetryToken((value) => value + 1);
      }, RETRY_DELAY_MS * Math.max(attemptRef.current, 1));
    };

    const run = async () => {
      if (cancelled || !shouldFetchRef.current) {
        return;
      }

      setIsTranslating(true);
      setTranslationFailed(false);
      setTranslationErrorKind(null);

      try {
        const isManualRetry = manualRetryRef.current;
        manualRetryRef.current = false;
        const result = await requestPostTranslation(content, locale, {
          context: context ?? undefined,
          immediate: requestImmediateRef.current,
          manual: isManualRetry
        });

        if (applyCachedTranslation()) {
          return;
        }

        if (
          cancelled ||
          requestVersionRef.current !== requestVersion ||
          !shouldFetchRef.current
        ) {
          clearTranslatingState();
          return;
        }

        if (
          result.sourceLocale === locale ||
          isSameAsOriginalContent(result.translatedContent, content)
        ) {
          setTranslatedContent(null);
          setSourceLocale(result.sourceLocale);
          setIsTranslating(false);
          setTranslationFailed(false);
          setTranslationErrorKind(null);
          setTranslationUnchanged(true);
          return;
        }

        // The "never translate from" list is applied to the language the server
        // actually reported: short posts detect as unknown locally, so the
        // preference can only be enforced here.
        if (isSourceLanguageSkipped(result.sourceLocale)) {
          setTranslatedContent(null);
          setSourceLocale(result.sourceLocale);
          setIsTranslating(false);
          setTranslationFailed(false);
          setTranslationErrorKind(null);
          return;
        }

        setTranslatedContent(result.translatedContent);
        setSourceLocale(result.sourceLocale);
        setIsTranslating(false);
        setTranslationFailed(false);
        setTranslationErrorKind(null);
        setTranslationUnchanged(false);
      } catch (error) {
        if (applyCachedTranslation()) {
          return;
        }

        if (
          cancelled ||
          requestVersionRef.current !== requestVersion ||
          !shouldFetchRef.current
        ) {
          clearTranslatingState();
          return;
        }

        const errorKind = classifyTranslationError(error);

        // Offline, rate-limit, timeout, and known recent failures should settle
        // cleanly right away instead of burning rapid retries: offline and
        // rate-limited errors auto-recover when the condition clears.
        if (
          errorKind === "offline" ||
          errorKind === "rate-limited" ||
          errorKind === "timeout" ||
          (error instanceof Error &&
            error.message === "Translation recently failed")
        ) {
          failTranslation(errorKind);
          return;
        }

        attemptRef.current += 1;
        scheduleRetry(errorKind);
      }
    };

    // Fetch as soon as the post is eligible (on screen + scroll idle, or
    // immediate). No artificial multi-second delay — translation is UX-critical.
    void run();

    return () => {
      cancelled = true;

      if (retryTimeout) {
        clearTimeout(retryTimeout);
      }
    };
  }, [
    content,
    context,
    immediate,
    isMainScrollIdleState,
    locale,
    retryToken,
    shouldFetch,
    translatedContent
  ]);

  useEffect(() => {
    if (!isTranslating) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setIsTranslating(false);

      if (!readCachedPostTranslation(content, locale) && !translatedContent) {
        setTranslationFailed(true);
        setTranslationErrorKind("timeout");
      }
    }, TRANSLATION_VISIBLE_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [content, isTranslating, locale, translatedContent]);

  const retryTranslation = useCallback(() => {
    manualRetryRef.current = true;
    attemptRef.current = 0;
    setTranslationFailed(false);
    setTranslationErrorKind(null);
    setTranslationUnchanged(false);
    setRetryToken((value) => value + 1);
  }, []);

  const requestTranslate = useCallback(async () => {
    attemptRef.current = 0;
    setTranslationFailed(false);
    setTranslationErrorKind(null);
    setTranslationUnchanged(false);
    setIsTranslating(true);

    let manualErrorKind: TranslationErrorKind = "failed";
    const outcome = await triggerManualPostTranslation(
      postId,
      content,
      locale,
      {
        context: context ?? undefined,
        onError: (kind) => {
          manualErrorKind = kind;
        }
      }
    );

    if (outcome === "unchanged") {
      setTranslationUnchanged(true);
      setIsTranslating(false);
      return;
    }

    if (outcome === "skipped") {
      setTranslationUnchanged(false);
      setIsTranslating(false);
      return;
    }

    if (outcome === "failed" || outcome === "no-content") {
      setTranslationFailed(true);
      setTranslationErrorKind(manualErrorKind);
      setIsTranslating(false);
      return;
    }

    // cached / translated — manual store effect applies content
    setIsTranslating(false);
  }, [content, context, locale, postId]);

  return {
    containerRef,
    isTranslating:
      (shouldTranslate || isManualTranslationPending) && isTranslating,
    requestTranslate,
    retryTranslation,
    setShowOriginal,
    /**
     * Latched: false only before the row has ever been eligible for this exact
     * post/content/locale. Every caller treats it as "keep the row mounted", so
     * a momentary gate flip can no longer collapse the slot.
     */
    shouldTranslate:
      isContentTranslatable &&
      sourceLocale !== locale &&
      !translationUnchanged &&
      (isControlLatched || isControlEligible),
    showOriginal,
    sourceLocale,
    translatedContent:
      sourceLocale === locale || translationUnchanged
        ? null
        : shouldTranslate || isManualTranslationRequested || translatedContent
          ? translatedContent
          : null,
    translationErrorKind,
    translationFailed,
    translationUnchanged
  };
};

export default useTranslatedPostContent;
