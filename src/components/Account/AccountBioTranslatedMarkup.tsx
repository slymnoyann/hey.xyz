import { useEffect, useRef, useState } from "react";
import PostTranslateControl from "@/components/Post/PostTranslateControl";
import Markup from "@/components/Shared/Markup";
import { FeedActiveProvider } from "@/components/Shared/Post/feedActiveContext";
import { FeedVisiblePostIdsProvider } from "@/components/Shared/Post/feedVisiblePostIdsContext";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import cn from "@/helpers/cn";
import getMentions from "@/helpers/getMentions";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { readCachedPostTranslation } from "@/helpers/translate/postTranslationService";
import { useLocale } from "@/hooks/useLocale";
import useTranslatedPostContent from "@/hooks/useTranslatedPostContent";
import { useTranslationSwapAnimation } from "@/hooks/useTranslationSwapAnimation";

/**
 * A bio starts translating about three screens before it scrolls in. Bio rows
 * are short, so this is ~15 rows of lead: enough for a translation round trip
 * (~0.8 s) to land before a fast scroll reaches the row, and still a small
 * slice of a 300-row list.
 */
const BIO_NEAR_VIEWPORT_ROOT_MARGIN = "300% 0px 300% 0px";

interface AccountBioTranslatedMarkupProps {
  address: string;
  bio: string;
  className?: string;
  /**
   * Hangs the translate control in the line above, at the right edge. It shows
   * up once the language is known; beside the text it made the bio wrap anew.
   */
  controlAbove?: boolean;
  immediate?: boolean;
  /**
   * For rows that lead to the profile: the words alone, as one paragraph. Links
   * and the translate control are on the profile itself.
   */
  isPlain?: boolean;
}

const AccountBioTranslatedMarkupContent = ({
  address,
  bio,
  className,
  controlAbove = false,
  immediate = false,
  isPlain = false
}: AccountBioTranslatedMarkupProps) => {
  const { locale } = useLocale();
  const hasCachedBio = Boolean(readCachedPostTranslation(bio, locale));
  const [canTranslate, setCanTranslate] = useState(
    () => immediate || hasCachedBio
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRootRef = useActiveScrollContainerRef();
  // A list (Connect, followers, search) renders every row up front. Translating
  // each row's bio on mount sent 20+ translation requests, three at a time,
  // for a page whose reader sees five rows; most of those bios were never on
  // screen. Wait until the row is near the viewport unless this is the profile
  // header bio (`immediate`) or the translation is already in local cache.
  const [isNearViewport, setIsNearViewport] = useState(
    () => immediate || hasCachedBio
  );

  useEffect(() => {
    if (immediate || readCachedPostTranslation(bio, locale)) {
      setIsNearViewport(true);
      return;
    }

    const element = containerRef.current;

    if (!element || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }

    setIsNearViewport(false);
    const scrollRoot = scrollRootRef?.current ?? null;
    // A row rendered outside the main column (a modal list) is clipped by its
    // own container, not by the column: observe it against the viewport.
    const root = scrollRoot?.contains(element) ? scrollRoot : null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { root, rootMargin: BIO_NEAR_VIEWPORT_ROOT_MARGIN }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [address, bio, immediate, locale, scrollRootRef]);

  useEffect(() => {
    if (immediate || readCachedPostTranslation(bio, locale)) {
      setCanTranslate(true);
      return;
    }

    setCanTranslate(false);

    return scheduleIdle(() => setCanTranslate(true), {
      delayMs: 120,
      timeoutMs: 400
    });
  }, [address, bio, immediate, locale]);

  const {
    isTranslating,
    retryTranslation,
    setShowOriginal,
    shouldTranslate,
    showOriginal,
    sourceLocale,
    translatedContent,
    translationErrorKind,
    translationFailed
  } = useTranslatedPostContent({
    content: bio,
    enabled: canTranslate && isNearViewport && bio.trim().length > 0,
    immediate,
    locale,
    postId: `bio:${address}`
  });

  const displayContent =
    showOriginal || !translatedContent ? bio : translatedContent;
  const translationSwapRef = useTranslationSwapAnimation<
    HTMLDivElement & HTMLParagraphElement
  >(
    `${address}\u0000${locale}`,
    translatedContent && !showOriginal ? "translated" : "original"
  );

  if (isPlain) {
    return (
      <div ref={containerRef}>
        <p className={className} ref={translationSwapRef}>
          {markdownToPlainText(displayContent)}
        </p>
      </div>
    );
  }

  // The same single icon posts use, beside the bio instead of a labelled line
  // under it: the wording lives in its tooltip and accessible name.
  return (
    <div
      className={cn(
        controlAbove ? "relative" : "flex items-start gap-1",
        className
      )}
      ref={containerRef}
    >
      <div className="min-w-0 flex-1" ref={translationSwapRef}>
        <Markup mentions={getMentions(displayContent)}>{displayContent}</Markup>
      </div>
      {shouldTranslate || isTranslating || translationFailed ? (
        <span
          className={cn(
            "h-5 w-9 shrink-0 empty:hidden",
            controlAbove ? "absolute -top-[27px] -right-2.5" : "relative -mr-1"
          )}
          // The server's page finds the control by this (serverViewTemplate).
          data-bio-translate-slot
        >
          <PostTranslateControl
            inHeader
            isTranslating={isTranslating}
            onRetryTranslation={retryTranslation}
            onShowOriginalChange={setShowOriginal}
            reserveSlot={shouldTranslate}
            showOriginal={showOriginal}
            sourceContent={bio}
            sourceLocale={sourceLocale}
            translatedContent={translatedContent}
            translationErrorKind={translationErrorKind}
            translationFailed={translationFailed}
            variant="bio"
          />
        </span>
      ) : null}
    </div>
  );
};

const AccountBioTranslatedMarkup = (props: AccountBioTranslatedMarkupProps) => (
  <FeedActiveProvider value={true}>
    <FeedVisiblePostIdsProvider value={null}>
      <AccountBioTranslatedMarkupContent {...props} />
    </FeedVisiblePostIdsProvider>
  </FeedActiveProvider>
);

export default AccountBioTranslatedMarkup;
