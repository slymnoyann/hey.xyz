import {
  type CSSProperties,
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import Markup from "@/components/Shared/Markup";
import { useFeedItemEstimateTier } from "@/components/Shared/Post/feedItemEstimateContext";
import { useFeedTranslatePostId } from "@/components/Shared/Post/feedTranslateScopeContext";
import { useFeedPostVisibility } from "@/components/Shared/Post/feedVisiblePostIdsContext";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import {
  usePostTranslateSlot,
  usePostTranslateSlotPlacement,
  usePostTranslateSlotRef
} from "@/context/PostTranslateSlotContext";
import {
  estimateFeedPostBodyShellHeightPx,
  FEED_BODY_CLAMP_LINES,
  getFeedClampedMarkupMaxHeightPx,
  getFeedShowMoreRowPx
} from "@/data/feedItemSizeEstimate";
import cn from "@/helpers/cn";
import {
  type FeedBodyHeightVariant,
  readFeedBodyReservedHeight,
  writeFeedBodyReservedHeight
} from "@/helpers/feedBodyHeightCache";
import {
  absorbHeightDeltaAboveReader,
  shouldAbsorbFeedHeightDelta,
  trackScrollTop
} from "@/helpers/feedHeightAnchor";
import type { FeedViewportTier } from "@/helpers/mobileFeedPerformance";
import { sanitizeBlueskyNewlines } from "@/helpers/prosekit/rehypePreserveEmptyParagraphs";
import { roundFeedLayoutPx } from "@/helpers/roundFeedLayoutPx";
import { sanitizeUnpairedSurrogates } from "@/helpers/sanitizeUnpairedSurrogates";
import { FEED_BODY_SHELL_ATTR } from "@/helpers/scroll/feedScrollDom";
import { shouldTranslatePostContent } from "@/helpers/translate/detectPostContentLanguage";
import { readCachedPostTranslation } from "@/helpers/translate/postTranslationService";
import useAutoTranslatePost from "@/hooks/useAutoTranslatePost";
import { useLocale } from "@/hooks/useLocale";
import { useTranslationSwapAnimation } from "@/hooks/useTranslationSwapAnimation";
import type { PostFragment } from "@/indexer/generated";

const ESTIMATE_VERTICAL_SLACK_PX = 14;

import PostTranslateControl, {
  type TranslateControlVariant
} from "./PostTranslateControl";

const FEED_SHOW_MORE_ROW_FALLBACK_PX = 22;
/** Matches `PostTranslateControl`'s `min-h-5` row (gap is `mb-1.5` / 6px). */
const FEED_TRANSLATE_ROW_PX = 20;
const FEED_TRANSLATE_SHELL_GAP_PX = 6;
/**
 * A translation up to about two lines shorter keeps the original's height, so
 * the media and cards below it stay put. A bigger drop closes the gap instead.
 */
const MAX_TRANSLATION_SHRINK_FLOOR_PX = 48;
const FEED_TRANSLATE_ROW_PLACEHOLDER_CLASS = "mb-1.5 h-5 shrink-0";

/**
 * Measures the shell as if the swap lock were off. The lock styles are only
 * cleared (and restored) when they are actually set: on mount they never are,
 * and the unconditional write → read → write pair invalidated layout once per
 * card. With a 124-post feed that was ~720 ms of forced reflow inside one
 * commit (profiled on Home → Notifications → back). Consecutive reads with no
 * writes in between share one layout pass; the measured height is identical.
 */
const measureUnlockedShellHeight = (shellElement: HTMLDivElement): number => {
  const previousMinHeight = shellElement.style.minHeight;
  const previousMaxHeight = shellElement.style.maxHeight;
  const previousOverflow = shellElement.style.overflow;

  if (!previousMinHeight && !previousMaxHeight && !previousOverflow) {
    return roundFeedLayoutPx(shellElement.getBoundingClientRect().height);
  }

  shellElement.style.minHeight = "";
  shellElement.style.maxHeight = "";
  shellElement.style.overflow = "";

  const height = roundFeedLayoutPx(shellElement.getBoundingClientRect().height);

  shellElement.style.minHeight = previousMinHeight;
  shellElement.style.maxHeight = previousMaxHeight;
  shellElement.style.overflow = previousOverflow;

  return height;
};

/**
 * Viewport width at the last real shell measurement. Cached heights are only
 * trusted while it is unchanged: a different width re-wraps the text.
 */
let lastShellMeasureViewportWidth = 0;

/**
 * Reading `window.innerWidth` flushes pending layout, so calling it per card
 * inside the commit cost ~150 ms on a 25-post load-more (profiled, mobile).
 * The width is read once and then only refreshed by `resize` (which also fires
 * on rotation), where layout is already up to date.
 */
let cachedViewportWidth = typeof window === "undefined" ? 0 : window.innerWidth;

if (typeof window !== "undefined") {
  window.addEventListener(
    "resize",
    () => {
      cachedViewportWidth = window.innerWidth;
    },
    { passive: true }
  );
}

const readViewportWidth = (): number => cachedViewportWidth;

const resolveEstimatedShellHeight = ({
  content,
  feedItemEstimateTier,
  reserveShowMoreRow,
  reserveTranslationRow,
  translatedContent,
  truncateToFiveLines
}: {
  content: string;
  feedItemEstimateTier: FeedViewportTier;
  reserveShowMoreRow: boolean;
  reserveTranslationRow: boolean;
  translatedContent?: string | null;
  truncateToFiveLines: boolean;
}): number => {
  const shellOptions = {
    reserveShowMoreRow,
    reserveTranslationRow,
    truncateToFiveLines
  };
  const originalEstimate = estimateFeedPostBodyShellHeightPx(
    content,
    feedItemEstimateTier,
    shellOptions
  );
  const translatedEstimate = translatedContent
    ? estimateFeedPostBodyShellHeightPx(
        translatedContent,
        feedItemEstimateTier,
        shellOptions
      )
    : 0;

  return roundFeedLayoutPx(
    Math.max(originalEstimate, translatedEstimate) +
      // A clipped text is as tall as its clip; only a guess needs slack.
      (truncateToFiveLines ? 0 : ESTIMATE_VERTICAL_SLACK_PX)
  );
};

interface PostTranslatedMarkupProps {
  afterMarkup?: ReactNode;
  articleTitle?: string | null;
  /** When true, article title renders as the page H1 (post detail only). */
  documentHeading?: boolean;
  className?: string;
  content: string;
  contentClassName?: string;
  disableTranslation?: boolean;
  immediate?: boolean;
  interactiveLinks?: boolean;
  /**
   * When false, strip bold / italic / strikethrough (feed + quote cards).
   * Defaults to keeping emphasis outside the feed translate scope.
   */
  keepInlineEmphasis?: boolean;
  linkPreviewUrl?: string | null;
  lineClampClassName?: string;
  mentions?: PostFragment["mentions"];
  postId: string;
  relaxShellHeightLock?: boolean;
  /**
   * First ~200 characters of the post this one replies to or quotes. It is read
   * by the translator for sense only and never rendered.
   */
  translationContext?: string | null;
  reserveShowMoreRow?: boolean;
  translateControlVariant?: TranslateControlVariant;
  truncateToFiveLines?: boolean;
}

const PostTranslatedMarkup = ({
  afterMarkup,
  articleTitle = null,
  className = "",
  content,
  contentClassName = "",
  disableTranslation = false,
  documentHeading = false,
  immediate = false,
  interactiveLinks = true,
  keepInlineEmphasis,
  linkPreviewUrl = null,
  lineClampClassName,
  mentions,
  postId,
  relaxShellHeightLock = false,
  reserveShowMoreRow = false,
  translateControlVariant = "default",
  translationContext = null,
  truncateToFiveLines = false
}: PostTranslatedMarkupProps) => {
  const { locale } = useLocale();
  // Quotes keep their own control: the row above belongs to the outer post.
  const translateSlotRef = usePostTranslateSlotRef();
  const slotElement = usePostTranslateSlot();
  const hasTranslateSlot =
    Boolean(translateSlotRef) &&
    translateControlVariant !== "compact" &&
    translateControlVariant !== "notification";
  const translateSlot = hasTranslateSlot ? slotElement : null;
  const translateSlotPlacement = usePostTranslateSlotPlacement();
  const feedPostId = useFeedTranslatePostId();
  const isFeedPost = feedPostId !== null;
  const { isPostNearViewport } = useFeedPostVisibility(postId, feedPostId);
  const shouldKeepInlineEmphasis = keepInlineEmphasis ?? !isFeedPost;
  const [canMountTranslateControl, setCanMountTranslateControl] = useState(
    !disableTranslation
  );
  const usesFeedBodyShell =
    isFeedPost && truncateToFiveLines && !relaxShellHeightLock;
  const feedItemEstimateTier = useFeedItemEstimateTier();
  const feedClampedMarkupMaxHeightPx = feedItemEstimateTier
    ? getFeedClampedMarkupMaxHeightPx(feedItemEstimateTier)
    : 118;
  const feedShowMoreRowPx = feedItemEstimateTier
    ? getFeedShowMoreRowPx(feedItemEstimateTier)
    : FEED_SHOW_MORE_ROW_FALLBACK_PX;
  const {
    containerRef,
    isTranslating,
    showOriginal,
    setShowOriginal,
    shouldTranslate,
    sourceLocale,
    translatedContent,
    translationErrorKind,
    translationFailed,
    translationUnchanged,
    requestTranslate
  } = useAutoTranslatePost(content, locale, postId, {
    context: translationContext,
    enabled: !disableTranslation,
    immediate
  });
  const translationSwapRef = useTranslationSwapAnimation<HTMLDivElement>(
    `${postId}\u0000${locale}`,
    translatedContent && !showOriginal ? "translated" : "original"
  );

  useEffect(() => {
    setCanMountTranslateControl(!disableTranslation);
  }, [disableTranslation]);

  const postBodyShellRef = useRef<HTMLDivElement>(null);
  const markupWrapRef = useRef<HTMLDivElement>(null);
  const originalShellHeightRef = useRef(0);
  const translatedShellHeightRef = useRef(0);
  const lastAppliedLockedShellHeightRef = useRef<number | null>(null);
  const peakReservedShellHeightRef = useRef(0);
  const prevPostIdRef = useRef(postId);
  // Only reserve the translate-control row when the post can actually get a
  // translation. Same-language posts must not render a phantom slot that adds
  // empty space above and below the body.
  const [reserveTranslationSlotLatched, setReserveTranslationSlotLatched] =
    useState(
      () =>
        isFeedPost &&
        (shouldTranslatePostContent(content, locale) ||
          Boolean(readCachedPostTranslation(content, locale)))
    );

  const resolveStableShellHeight = useCallback(
    (height: number): number => {
      const showMoreReservePx =
        reserveShowMoreRow && truncateToFiveLines ? feedShowMoreRowPx : 0;

      if (!truncateToFiveLines) {
        return height;
      }

      const maxShellHeight =
        (hasTranslateSlot
          ? 0
          : FEED_TRANSLATE_ROW_PX + FEED_TRANSLATE_SHELL_GAP_PX) +
        feedClampedMarkupMaxHeightPx +
        showMoreReservePx;

      if (height > maxShellHeight) {
        return maxShellHeight;
      }

      return height;
    },
    [
      feedClampedMarkupMaxHeightPx,
      feedShowMoreRowPx,
      hasTranslateSlot,
      reserveShowMoreRow,
      truncateToFiveLines
    ]
  );

  const resolveEstimatedReservedShellHeight = useCallback(():
    | number
    | undefined => {
    if (!usesFeedBodyShell || !feedItemEstimateTier) {
      return undefined;
    }

    const cachedTranslation = readCachedPostTranslation(content, locale);

    return resolveStableShellHeight(
      resolveEstimatedShellHeight({
        content,
        feedItemEstimateTier,
        reserveShowMoreRow,
        reserveTranslationRow: !hasTranslateSlot,
        translatedContent: cachedTranslation,
        truncateToFiveLines
      })
    );
  }, [
    content,
    feedItemEstimateTier,
    hasTranslateSlot,
    locale,
    reserveShowMoreRow,
    resolveStableShellHeight,
    truncateToFiveLines,
    usesFeedBodyShell
  ]);

  const resolveLockedShellHeight = useCallback((): number => {
    return resolveStableShellHeight(
      Math.max(originalShellHeightRef.current, translatedShellHeightRef.current)
    );
  }, [resolveStableShellHeight]);

  const readCachedReservedBodyHeight = useCallback(
    (
      variant: FeedBodyHeightVariant,
      variantContent: string
    ): number | undefined => {
      if (!isFeedPost) {
        return undefined;
      }

      const cached = readFeedBodyReservedHeight(
        postId,
        locale,
        variantContent,
        variant
      );

      if (cached === undefined) {
        return undefined;
      }

      return resolveStableShellHeight(cached);
    },
    [isFeedPost, locale, postId, resolveStableShellHeight]
  );

  const readMaxCachedReservedBodyHeight = useCallback(():
    | number
    | undefined => {
    const originalCached = readCachedReservedBodyHeight("original", content);
    const translatedCached = translatedContent
      ? readCachedReservedBodyHeight("translated", translatedContent)
      : undefined;
    const maxCached = Math.max(originalCached ?? 0, translatedCached ?? 0);

    if (maxCached <= 0) {
      return undefined;
    }

    return maxCached;
  }, [content, readCachedReservedBodyHeight, translatedContent]);

  const [reservedShellHeight, setReservedShellHeight] = useState<
    number | undefined
  >(() => {
    if (!usesFeedBodyShell || !feedItemEstimateTier) {
      return undefined;
    }

    const cached = readFeedBodyReservedHeight(
      postId,
      locale,
      content,
      "original"
    );

    if (cached !== undefined) {
      const showMoreReservePx =
        reserveShowMoreRow && truncateToFiveLines ? feedShowMoreRowPx : 0;
      const maxShellHeight =
        (hasTranslateSlot
          ? 0
          : FEED_TRANSLATE_ROW_PX + FEED_TRANSLATE_SHELL_GAP_PX) +
        feedClampedMarkupMaxHeightPx +
        showMoreReservePx;
      return Math.min(cached, maxShellHeight);
    }

    const cachedTranslation = readCachedPostTranslation(content, locale);

    return resolveEstimatedShellHeight({
      content,
      feedItemEstimateTier,
      reserveShowMoreRow,
      reserveTranslationRow: !hasTranslateSlot,
      translatedContent: cachedTranslation,
      truncateToFiveLines
    });
  });

  // Same verdict the mount layout effect reaches one render later: with a
  // cached reserve for this post the swap is already safe. Starting from it
  // means a remount (back to Home, tab switch) paints the cached translation
  // directly instead of painting the original, then re-rendering and
  // re-measuring every card to swap it in.
  // A translation that is already in the cache when the card mounts has never
  // been preceded by the original on screen, so there is no swap to protect:
  // the card can paint it directly. It used to render the original, measure it,
  // then re-render and re-measure with the translation — all before the first
  // paint. On the first open of a 122-post Following tab that double pass was
  // most of an ~0.9 s freeze (profiled, mobile).
  const mountedWithTranslationRef = useRef(
    isFeedPost && Boolean(translatedContent)
  );
  const [canSwapToTranslatedContent, setCanSwapToTranslatedContent] = useState(
    () =>
      !isFeedPost ||
      mountedWithTranslationRef.current ||
      readMaxCachedReservedBodyHeight() !== undefined
  );

  const bumpReservedShellHeight = useCallback((candidate: number): number => {
    if (candidate <= 0) {
      return peakReservedShellHeightRef.current;
    }

    const next = Math.max(peakReservedShellHeightRef.current, candidate);
    peakReservedShellHeightRef.current = next;

    setReservedShellHeight((previous) => {
      const merged = Math.max(previous ?? 0, next);
      return previous === merged ? previous : merged;
    });

    return next;
  }, []);

  const handleShowOriginalChange = useCallback(
    (nextShowOriginal: boolean) => {
      setShowOriginal(nextShowOriginal);
    },
    [setShowOriginal]
  );

  const sourceContent = useMemo(() => {
    if (disableTranslation || showOriginal || translationFailed) {
      return sanitizeUnpairedSurrogates(content);
    }

    if (translatedContent && !isTranslating) {
      if (!isFeedPost || canSwapToTranslatedContent) {
        return sanitizeUnpairedSurrogates(translatedContent);
      }
    }

    return sanitizeUnpairedSurrogates(content);
  }, [
    canSwapToTranslatedContent,
    content,
    disableTranslation,
    isFeedPost,
    isTranslating,
    showOriginal,
    translatedContent,
    translationFailed
  ]);

  const hasAfterMarkup = Boolean(afterMarkup);

  useLayoutEffect(() => {
    if (prevPostIdRef.current !== postId) {
      prevPostIdRef.current = postId;
      originalShellHeightRef.current = 0;
      translatedShellHeightRef.current = 0;
      lastAppliedLockedShellHeightRef.current = null;
      peakReservedShellHeightRef.current = 0;
      // A reused card shows a different post: back to the guarded swap.
      mountedWithTranslationRef.current = false;
      setReserveTranslationSlotLatched(
        isFeedPost &&
          (shouldTranslatePostContent(content, locale) ||
            Boolean(readCachedPostTranslation(content, locale)))
      );
    }

    setCanSwapToTranslatedContent(
      !isFeedPost ||
        mountedWithTranslationRef.current ||
        readMaxCachedReservedBodyHeight() !== undefined
    );
    bumpReservedShellHeight(
      Math.max(
        readMaxCachedReservedBodyHeight() ?? 0,
        resolveEstimatedReservedShellHeight() ?? 0
      )
    );
  }, [
    bumpReservedShellHeight,
    content,
    feedClampedMarkupMaxHeightPx,
    isFeedPost,
    locale,
    postId,
    readMaxCachedReservedBodyHeight,
    resolveEstimatedReservedShellHeight,
    truncateToFiveLines
  ]);

  const displayContent = useMemo(() => {
    if (!truncateToFiveLines || !sourceContent) {
      return sourceContent;
    }

    const lines = sanitizeBlueskyNewlines(sourceContent).split("\n");

    if (!lines.length) {
      return sourceContent;
    }

    return lines.slice(0, FEED_BODY_CLAMP_LINES).join("\n");
  }, [sourceContent, truncateToFiveLines]);

  useLayoutEffect(() => {
    if (prevPostIdRef.current !== postId) {
      lastAppliedLockedShellHeightRef.current = null;
    }
  }, [postId]);

  useLayoutEffect(() => {
    if (!isFeedPost) {
      setCanSwapToTranslatedContent(true);
      return;
    }

    if (!translatedContent) {
      setCanSwapToTranslatedContent(false);
      return;
    }

    if (
      mountedWithTranslationRef.current ||
      readMaxCachedReservedBodyHeight() !== undefined
    ) {
      setCanSwapToTranslatedContent(true);
      return;
    }

    if (peakReservedShellHeightRef.current > 0) {
      setCanSwapToTranslatedContent(true);
      return;
    }

    if (translatedShellHeightRef.current <= 0 && feedItemEstimateTier) {
      translatedShellHeightRef.current = resolveStableShellHeight(
        resolveEstimatedShellHeight({
          content: translatedContent,
          feedItemEstimateTier,
          reserveShowMoreRow,
          reserveTranslationRow: !hasTranslateSlot,
          truncateToFiveLines
        })
      );
    }

    setCanSwapToTranslatedContent(
      originalShellHeightRef.current > 0 && translatedShellHeightRef.current > 0
    );
  }, [
    content,
    feedItemEstimateTier,
    isFeedPost,
    locale,
    postId,
    readMaxCachedReservedBodyHeight,
    reserveShowMoreRow,
    reservedShellHeight,
    translatedContent,
    truncateToFiveLines,
    resolveStableShellHeight
  ]);

  useEffect(() => {
    if (!isFeedPost || !shouldTranslate) {
      return;
    }

    setReserveTranslationSlotLatched(true);
  }, [isFeedPost, shouldTranslate]);

  const showingTranslated =
    Boolean(translatedContent) && !showOriginal && !isTranslating;

  const shouldReserveTranslationHeight = translationUnchanged
    ? false
    : isFeedPost
      ? reserveTranslationSlotLatched ||
        shouldTranslate ||
        Boolean(translatedContent) ||
        isTranslating
      : shouldTranslate || Boolean(translatedContent) || isTranslating;

  const embedAfterMarkupInReserve =
    isFeedPost && shouldReserveTranslationHeight && hasAfterMarkup;

  const reserveShowMoreRowHeight =
    embedAfterMarkupInReserve && reserveShowMoreRow
      ? feedShowMoreRowPx
      : undefined;

  useLayoutEffect(() => {
    if (!shouldReserveTranslationHeight) {
      return;
    }

    const shellElement = postBodyShellRef.current;

    if (!shellElement) {
      return;
    }

    // Feed rows far from the viewport are `content-visibility: auto`, so the
    // browser skips their layout — until this read forces it. On a phone's
    // first feed render that was ~115 ms of forced layout in one commit, for
    // rows nobody can see. Nothing reads the height before a translation can
    // land, and translation only starts near the viewport, so measure then:
    // becoming near re-runs this effect.
    if (!isPostNearViewport) {
      return;
    }

    // A card that mounted with its translation already on screen has no swap
    // pending, so nothing reads this height: the lock only engages while a
    // translation is in flight, and that state change re-runs this effect and
    // measures then. Skipping it here avoids a forced layout per card on the
    // first open of a tab (~220 ms across a 122-post feed, profiled).
    if (mountedWithTranslationRef.current && showingTranslated) {
      return;
    }

    // A remount (back to Home, tab switch) re-ran this measurement on every
    // card even though the same post, locale and text had already written its
    // height to the cache — ~560 ms of forced layout across 124 posts, mostly
    // on cards outside the viewport. The reserve is already seeded from that
    // cache above, so reusing the cached value changes nothing as long as the
    // viewport width (and therefore line wrapping) is the same.
    const measuringTranslated = showingTranslated && Boolean(translatedContent);
    const cachedVariantHeight =
      lastShellMeasureViewportWidth > 0 &&
      lastShellMeasureViewportWidth === readViewportWidth()
        ? readCachedReservedBodyHeight(
            measuringTranslated ? "translated" : "original",
            measuringTranslated ? (translatedContent ?? "") : content
          )
        : undefined;
    let height = cachedVariantHeight;

    if (height === undefined) {
      height = measureUnlockedShellHeight(shellElement);
      lastShellMeasureViewportWidth = readViewportWidth();
    }

    if (height <= 8) {
      return;
    }

    const stableHeight = resolveStableShellHeight(height);

    if (stableHeight <= 0) {
      return;
    }

    if (showingTranslated && translatedContent) {
      translatedShellHeightRef.current = Math.max(
        translatedShellHeightRef.current,
        stableHeight
      );
    } else {
      originalShellHeightRef.current = Math.max(
        originalShellHeightRef.current,
        stableHeight
      );
    }

    const lockedHeight = resolveLockedShellHeight();

    if (lockedHeight <= 0) {
      return;
    }

    const nextReserved = bumpReservedShellHeight(lockedHeight);

    if (
      lastAppliedLockedShellHeightRef.current !== null &&
      nextReserved <= lastAppliedLockedShellHeightRef.current
    ) {
      return;
    }

    lastAppliedLockedShellHeightRef.current = nextReserved;

    if (isFeedPost) {
      if (originalShellHeightRef.current > 0) {
        writeFeedBodyReservedHeight(
          postId,
          locale,
          content,
          originalShellHeightRef.current,
          "original"
        );
      }

      if (translatedContent && translatedShellHeightRef.current > 0) {
        writeFeedBodyReservedHeight(
          postId,
          locale,
          translatedContent,
          translatedShellHeightRef.current,
          "translated"
        );
      }

      setCanSwapToTranslatedContent(
        !translatedContent ||
          mountedWithTranslationRef.current ||
          readMaxCachedReservedBodyHeight() !== undefined ||
          peakReservedShellHeightRef.current > 0 ||
          (originalShellHeightRef.current > 0 &&
            translatedShellHeightRef.current > 0)
      );
    }
  }, [
    bumpReservedShellHeight,
    content,
    displayContent,
    embedAfterMarkupInReserve,
    isFeedPost,
    isPostNearViewport,
    isTranslating,
    locale,
    postId,
    reserveShowMoreRow,
    reserveShowMoreRowHeight,
    resolveLockedShellHeight,
    resolveStableShellHeight,
    readCachedReservedBodyHeight,
    readMaxCachedReservedBodyHeight,
    shouldReserveTranslationHeight,
    showOriginal,
    showingTranslated,
    translatedContent
  ]);

  const isAwaitingTranslationSwap =
    Boolean(translatedContent) && !showOriginal && !canSwapToTranslatedContent;

  /**
   * The lock reserves a fixed shell height while a swap is pending. That is only
   * safe when the body is clamped to seven lines: there the reserved height is a
   * real upper bound. On an unclamped post the translation can be longer than
   * the original, and `minHeight` + `overflow: hidden` would cut the last lines
   * off. Unclamped posts keep their natural height and the swap is compensated
   * by scroll instead.
   */
  const shouldLockShellHeight =
    usesFeedBodyShell &&
    truncateToFiveLines &&
    Boolean(reservedShellHeight) &&
    (isTranslating || isAwaitingTranslationSwap);

  const shellStyle = useMemo<CSSProperties | undefined>(() => {
    if (!shouldLockShellHeight || !reservedShellHeight) {
      return undefined;
    }

    return {
      maxHeight: reservedShellHeight,
      minHeight: reservedShellHeight,
      overflow: "hidden"
    };
  }, [reservedShellHeight, shouldLockShellHeight]);

  const activeScrollRef = useActiveScrollContainerRef();
  const lastShellHeightRef = useRef(0);
  const lastMeasuredContentRef = useRef(sourceContent);

  // The pre-swap height is read while the DOM still holds the old text: the
  // render that brings new content runs before React commits it. This replaces
  // a mount-time read on every card (a forced layout per post, ~170 ms on a
  // 124-post feed) with one read on the cards whose text actually changes.
  if (
    lastMeasuredContentRef.current !== sourceContent &&
    postBodyShellRef.current
  ) {
    lastShellHeightRef.current = roundFeedLayoutPx(
      postBodyShellRef.current.getBoundingClientRect().height
    );
  }

  useEffect(() => {
    const scrollElement = activeScrollRef?.current;

    if (scrollElement) {
      trackScrollTop(scrollElement);
    }
  }, [activeScrollRef]);

  useLayoutEffect(() => {
    const shellElement = postBodyShellRef.current;
    const didContentChange = lastMeasuredContentRef.current !== sourceContent;

    lastMeasuredContentRef.current = sourceContent;

    // Only the commit that replaces the text can move content above the reader.
    if (!shellElement || !didContentChange) {
      return;
    }

    if (!shouldLockShellHeight) {
      shellElement.style.minHeight = "";
    }

    let nextHeight = roundFeedLayoutPx(
      shellElement.getBoundingClientRect().height
    );
    const previousHeight = lastShellHeightRef.current;
    const shrink = previousHeight - nextHeight;

    if (
      isFeedPost &&
      showingTranslated &&
      !shouldLockShellHeight &&
      shrink > 0 &&
      shrink <= MAX_TRANSLATION_SHRINK_FLOOR_PX
    ) {
      shellElement.style.minHeight = `${previousHeight}px`;
      nextHeight = previousHeight;
    }

    lastShellHeightRef.current = nextHeight;

    if (previousHeight <= 0 || nextHeight <= 0) {
      return;
    }

    const delta = nextHeight - previousHeight;

    if (delta === 0) {
      return;
    }

    const scrollElement = activeScrollRef?.current;

    if (!scrollElement) {
      return;
    }

    const scrollportTop = scrollElement.getBoundingClientRect().top;
    const shellTop = shellElement.getBoundingClientRect().top;

    // Only a card that already starts above the visible area can yank the
    // reader. Growth and shrink both count. A card still on screen or below
    // grows downward and leaves scrollTop alone.
    if (!shouldAbsorbFeedHeightDelta(shellTop, scrollportTop)) {
      return;
    }

    absorbHeightDeltaAboveReader(scrollElement, delta);
  }, [
    activeScrollRef,
    isFeedPost,
    shouldLockShellHeight,
    showingTranslated,
    sourceContent
  ]);

  const translateControl =
    disableTranslation ? null : canMountTranslateControl ? (
      <PostTranslateControl
        inContextRow={hasTranslateSlot}
        inHeader={hasTranslateSlot && translateSlotPlacement === "header"}
        isTranslating={isTranslating}
        onRetryTranslation={() => {
          void requestTranslate();
        }}
        onShowOriginalChange={handleShowOriginalChange}
        reserveSlot={shouldReserveTranslationHeight}
        showOriginal={showOriginal}
        sourceContent={content}
        sourceLocale={sourceLocale}
        translatedContent={translatedContent}
        translationErrorKind={translationErrorKind}
        translationFailed={translationFailed}
        translationUnchanged={translationUnchanged}
        variant={translateControlVariant}
      />
    ) : shouldReserveTranslationHeight ? (
      <div aria-hidden className={FEED_TRANSLATE_ROW_PLACEHOLDER_CLASS} />
    ) : null;

  return (
    <div className={cn("break-words", className)} ref={containerRef}>
      <div
        {...{ [FEED_BODY_SHELL_ATTR]: "" }}
        className={cn(
          shouldReserveTranslationHeight && "flex min-h-0 flex-col"
        )}
        ref={postBodyShellRef}
        style={shellStyle}
      >
        {translateSlot && translateControl
          ? createPortal(translateControl, translateSlot)
          : hasTranslateSlot
            ? null
            : translateControl}
        {articleTitle ? (
          documentHeading ? (
            <h1 className="mb-2 font-semibold text-base text-text-primary leading-snug sm:text-lg">
              {articleTitle}
            </h1>
          ) : (
            <h2 className="mb-2 font-semibold text-base text-text-primary leading-snug sm:text-lg">
              {articleTitle}
            </h2>
          )
        ) : null}
        <div
          className={cn(
            "relative min-h-0 flex-1",
            embedAfterMarkupInReserve &&
              truncateToFiveLines &&
              "flex flex-col overflow-hidden"
          )}
          ref={markupWrapRef}
        >
          {displayContent?.trim() ? (
            <div
              className={cn(
                embedAfterMarkupInReserve &&
                  truncateToFiveLines &&
                  "min-h-0 overflow-hidden"
              )}
            >
              <div ref={translationSwapRef}>
                <Markup
                  className={cn(
                    lineClampClassName,
                    lineClampClassName?.includes("line-clamp") &&
                      "descender-safe",
                    "markup linkify break-words text-text-primary",
                    contentClassName
                  )}
                  interactiveLinks={interactiveLinks}
                  keepInlineEmphasis={shouldKeepInlineEmphasis}
                  linkPreviewUrl={linkPreviewUrl}
                  mentions={mentions}
                >
                  {displayContent}
                </Markup>
              </div>
            </div>
          ) : null}
          {embedAfterMarkupInReserve ? (
            <div
              className="shrink-0"
              style={
                reserveShowMoreRowHeight
                  ? { minHeight: reserveShowMoreRowHeight }
                  : undefined
              }
            >
              {afterMarkup}
            </div>
          ) : null}
        </div>
      </div>
      {embedAfterMarkupInReserve ? null : afterMarkup}
    </div>
  );
};

export default memo(PostTranslatedMarkup);
