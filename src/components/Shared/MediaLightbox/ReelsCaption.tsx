import { memo, useMemo } from "react";
import { Link } from "react-router";
import PostTranslateControl from "@/components/Post/PostTranslateControl";
import Markup from "@/components/Shared/Markup";
import { FeedActiveProvider } from "@/components/Shared/Post/feedActiveContext";
import { FeedVisiblePostIdsProvider } from "@/components/Shared/Post/feedVisiblePostIdsContext";
import cn from "@/helpers/cn";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import { useLocale } from "@/hooks/useLocale";
import useTranslatedPostContent from "@/hooks/useTranslatedPostContent";
import { useTranslationSwapAnimation } from "@/hooks/useTranslationSwapAnimation";
import type { PostMentionFragment } from "@/indexer/generated";

const CAPTION_COLLAPSE_THRESHOLD = 140;

interface ReelsCaptionProps {
  content: string;
  expanded: boolean;
  isActive: boolean;
  mentions?: PostMentionFragment[];
  onCloseAndNavigate: () => void;
  onExpandedChange: (expanded: boolean) => void;
  postId: string;
  postPath: string;
}

const ReelsCaptionContent = ({
  content,
  expanded,
  isActive,
  mentions,
  onCloseAndNavigate,
  onExpandedChange,
  postId,
  postPath
}: ReelsCaptionProps) => {
  const { locale, t } = useLocale();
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
    content,
    enabled: isActive && content.trim().length > 0,
    immediate: true,
    locale,
    postId
  });
  const translationSwapRef = useTranslationSwapAnimation<HTMLDivElement>(
    `${postId}\u0000${locale}`,
    translatedContent && !showOriginal ? "translated" : "original"
  );

  const displayContent = useMemo(() => {
    if (showOriginal || !translatedContent) {
      return content;
    }

    return translatedContent;
  }, [content, showOriginal, translatedContent]);

  const plainCaption = markdownToPlainText(displayContent);
  const canExpandCaption = plainCaption.length > CAPTION_COLLAPSE_THRESHOLD;
  const showTranslateControls =
    shouldTranslate || isTranslating || translationFailed;
  const showMetaRow = canExpandCaption || showTranslateControls;

  const metaActionClassName =
    "relative inline-flex min-h-6 shrink-0 items-center py-0.5 leading-none outline-none";

  const openPostLink = (
    <Link
      aria-label={t("post.openPost")}
      className={cn(
        metaActionClassName,
        "font-medium text-white/90 text-xs underline-offset-2 transition-colors duration-150 ease-standard hover:text-white hover:underline focus-visible:underline md:text-sm"
      )}
      onClick={onCloseAndNavigate}
      to={postPath}
    >
      {t("post.openPost")}
    </Link>
  );

  if (!plainCaption && !showMetaRow) {
    return null;
  }

  return (
    <div className="min-w-0 space-y-1.5">
      {plainCaption ? (
        <div className="dark min-w-0 text-left text-sm text-white/95 leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
          <div
            className={cn(
              "markup linkify break-words text-sm text-white/95",
              !expanded &&
                canExpandCaption &&
                "descender-safe line-clamp-3 md:line-clamp-4"
            )}
            ref={translationSwapRef}
          >
            <Markup
              className="markup linkify break-words text-sm text-white/95 [&_a:hover]:text-brand-300 [&_a:hover]:underline [&_a]:text-brand-400 [&_a]:transition-colors [&_a]:duration-150"
              interactiveLinks
              mentions={mentions}
            >
              {displayContent}
            </Markup>
          </div>
        </div>
      ) : null}

      {showMetaRow ? (
        <div className="dark relative z-raised flex min-h-6 min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            {canExpandCaption ? (
              <button
                aria-expanded={expanded}
                aria-label={expanded ? t("post.showLess") : t("post.showMore")}
                className={cn(
                  metaActionClassName,
                  "font-semibold text-white/80 text-xs transition-colors duration-150 ease-standard hover:text-white md:text-sm"
                )}
                onClick={() => onExpandedChange(!expanded)}
                type="button"
              >
                {expanded ? t("post.showLess") : t("post.showMore")}
              </button>
            ) : null}

            {canExpandCaption && showTranslateControls ? (
              <span
                aria-hidden="true"
                className="text-white/40 text-xs leading-none"
              >
                {" · "}
              </span>
            ) : null}

            {showTranslateControls ? (
              <PostTranslateControl
                isTranslating={isTranslating}
                onRetryTranslation={retryTranslation}
                onShowOriginalChange={setShowOriginal}
                showOriginal={showOriginal}
                slotClassName="mb-0 min-w-0"
                sourceContent={content}
                sourceLocale={sourceLocale}
                translatedContent={translatedContent}
                translationErrorKind={translationErrorKind}
                translationFailed={translationFailed}
                variant="compact"
              />
            ) : null}
          </div>
          {openPostLink}
        </div>
      ) : null}
    </div>
  );
};

const ReelsCaption = (props: ReelsCaptionProps) => (
  <FeedActiveProvider value={true}>
    <FeedVisiblePostIdsProvider value={null}>
      <ReelsCaptionContent {...props} />
    </FeedVisiblePostIdsProvider>
  </FeedActiveProvider>
);

export default memo(ReelsCaption);
