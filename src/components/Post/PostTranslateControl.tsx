import {
  ArrowPathIcon,
  ClockIcon,
  ExclamationCircleIcon,
  LanguageIcon
} from "@heroicons/react/24/outline";
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { CONTEXT_ROW_ICON_CLASS } from "@/components/Post/Type/contextRowStyles";
import cn from "@/helpers/cn";
import { getPostSourceLanguageLabelFromLocale } from "@/helpers/translate/getPostSourceLanguageLabel";
import type { TranslationErrorKind } from "@/helpers/translate/postTranslationService";
import { useLocale } from "@/hooks/useLocale";

export type TranslateControlVariant =
  | "bio"
  | "compact"
  | "default"
  | "detail"
  | "feed"
  | "notification";

const TRANSLATE_SLOT_CLASS =
  "mb-1.5 flex min-h-5 shrink-0 items-center text-xs";

const TRANSLATE_ROW_INNER_CLASS = "flex h-full min-w-0 items-center gap-x-1.5";

/**
 * On a shared row the wordy half gives way first: the icon and the button say
 * enough, and the community and repost names keep their room.
 */
const CONTEXT_ROW_LABEL_CLASS =
  "@max-[26rem]:group-data-[parts=1]/context:sr-only @max-[40rem]:group-data-[parts=2]/context:sr-only @max-[52rem]:group-data-[parts=3]/context:sr-only";

const TRANSLATE_ACTION_TOUCH_CLASS = cn(
  "descender-safe relative inline-flex min-h-5 items-center px-0.5 py-0 underline-offset-2 hover:underline",
  "before:absolute before:-inset-y-3.5 before:-inset-x-2 before:content-['']"
);

// Grows upwards only: the author's name is right below the row.
const TRANSLATE_ACTION_CONTEXT_CLASS =
  "relative inline-flex min-h-5 items-center px-0.5 py-0 underline-offset-2 hover:underline before:absolute before:-inset-x-2 before:-top-3.5 before:bottom-0 before:content-['']";

const TRANSLATE_ACTION_COMPACT_CLASS = cn(
  "descender-safe relative inline-flex min-h-6 items-center px-0.5 py-0.5 underline-offset-2 hover:underline",
  "before:absolute before:-inset-y-2.5 before:-inset-x-2 before:content-['']"
);

interface PostTranslateControlProps {
  isTranslating: boolean;
  onRetryTranslation: () => void;
  onShowOriginalChange: (showOriginal: boolean) => void;
  reserveSlot?: boolean;
  showOriginal: boolean;
  sourceContent: string;
  sourceLocale?: string | null;
  translatedContent: string | null;
  translationErrorKind?: TranslationErrorKind | null;
  translationFailed: boolean;
  /** Translation resolved to the same text as the source (already in viewer language). */
  translationUnchanged?: boolean;
  /** The control sits on the post's context row instead of its own line. */
  inContextRow?: boolean;
  /**
   * The control sits in the post header beside the `...` menu: one icon
   * button, its wording in the tooltip and accessible name.
   */
  inHeader?: boolean;
  slotClassName?: string;
  variant?: TranslateControlVariant;
}

const PostTranslateControl = ({
  inContextRow = false,
  inHeader = false,
  isTranslating,
  onRetryTranslation,
  onShowOriginalChange,
  reserveSlot = false,
  showOriginal,
  sourceContent,
  sourceLocale = null,
  translatedContent,
  translationErrorKind = null,
  translationFailed,
  translationUnchanged = false,
  slotClassName = "",
  variant = "default"
}: PostTranslateControlProps) => {
  const { locale, t } = useLocale();
  const wasTranslatingRef = useRef(isTranslating);
  const [liveMessage, setLiveMessage] = useState("");

  const sourceLanguageLabel = useMemo(() => {
    if (sourceLocale) {
      return getPostSourceLanguageLabelFromLocale(
        sourceLocale,
        sourceContent,
        t,
        locale
      );
    }

    if (translatedContent) {
      return getPostSourceLanguageLabelFromLocale(
        null,
        sourceContent,
        t,
        locale
      );
    }

    return t("post.translate.unknownSourceLanguage");
  }, [locale, sourceContent, sourceLocale, t, translatedContent]);

  const translatedFromParts = useMemo(() => {
    const template = t("post.translate.translatedFrom");
    const marker = "{language}";
    const markerIndex = template.indexOf(marker);

    if (markerIndex === -1) {
      return {
        after: "",
        before: template,
        language: sourceLanguageLabel
      };
    }

    return {
      after: template.slice(markerIndex + marker.length),
      before: template.slice(0, markerIndex),
      language: sourceLanguageLabel
    };
  }, [sourceLanguageLabel, t]);

  const renderTranslatedFromLabel = () => {
    const mutedClass = "text-text-secondary";

    return (
      <span>
        {translatedFromParts.before ? (
          <span className={mutedClass}>{translatedFromParts.before}</span>
        ) : null}
        <span className={mutedClass}>{translatedFromParts.language}</span>
        {translatedFromParts.after ? (
          <span className={mutedClass}>{translatedFromParts.after}</span>
        ) : null}
      </span>
    );
  };

  const showLoadingState =
    isTranslating && !translatedContent && !translationFailed;

  const errorMessage = useMemo(() => {
    if (translationErrorKind === "offline") {
      return t("post.translate.failedOffline");
    }

    if (translationErrorKind === "rate-limited") {
      return t("post.translate.failedRateLimited");
    }

    if (translationErrorKind === "timeout") {
      return t("post.translate.failedTimeout");
    }

    return t("post.translate.failed");
  }, [t, translationErrorKind]);

  useEffect(() => {
    const wasTranslating = wasTranslatingRef.current;
    wasTranslatingRef.current = isTranslating;

    if (!wasTranslating || isTranslating) {
      return;
    }

    if (translationFailed) {
      setLiveMessage(errorMessage);
      return;
    }

    if (translatedContent) {
      setLiveMessage(t("post.translate.translationReady"));
    }
  }, [errorMessage, isTranslating, t, translatedContent, translationFailed]);

  useEffect(() => {
    if (!liveMessage) {
      return;
    }

    const timeout = window.setTimeout(() => setLiveMessage(""), 1000);
    return () => window.clearTimeout(timeout);
  }, [liveMessage]);

  const handleStopNavigation = useCallback((event: MouseEvent<HTMLElement>) => {
    event.stopPropagation();
  }, []);

  const handleToggleOriginal = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      onShowOriginalChange(!showOriginal);
    },
    [onShowOriginalChange, showOriginal]
  );

  const handleToggleOriginalKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }

      event.preventDefault();
      event.currentTarget.click();
    },
    []
  );

  const handleRetryTranslation = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      onRetryTranslation();
    },
    [onRetryTranslation]
  );

  const handleRetryTranslationKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }

      event.preventDefault();
      event.currentTarget.click();
    },
    []
  );

  const actionTouchClass = inContextRow
    ? TRANSLATE_ACTION_CONTEXT_CLASS
    : variant === "compact"
      ? TRANSLATE_ACTION_COMPACT_CLASS
      : TRANSLATE_ACTION_TOUCH_CLASS;

  const contextIconClass = inContextRow
    ? CONTEXT_ROW_ICON_CLASS
    : "size-icon-2xs";
  const contextLabelClass = inContextRow ? CONTEXT_ROW_LABEL_CLASS : "";

  const renderTranslateAction = () => (
    <div
      className={TRANSLATE_ROW_INNER_CLASS}
      onClick={handleStopNavigation}
      onPointerDown={handleStopNavigation}
    >
      <button
        aria-label={t("post.translate.buttonAria")}
        className={cn(
          actionTouchClass,
          "gap-x-1 font-medium text-text-secondary transition-colors duration-150 ease-standard hover:text-text-primary"
        )}
        onClick={handleRetryTranslation}
        onKeyDown={handleRetryTranslationKeyDown}
        tabIndex={0}
        type="button"
      >
        <LanguageIcon
          aria-hidden
          className={cn(contextIconClass, "shrink-0")}
        />
        <span>{t("post.translate.button")}</span>
      </button>
    </div>
  );

  const renderToggleButton = () => {
    if (variant === "notification" || !translatedContent) {
      return null;
    }

    const label = showOriginal
      ? t("post.translate.showTranslated")
      : t("post.translate.showOriginal");

    return (
      <button
        aria-label={
          showOriginal
            ? t("post.translate.showTranslatedAria")
            : t("post.translate.showOriginalAria")
        }
        aria-pressed={!showOriginal}
        // Calm interactive control: distinct from passive metadata via medium
        // weight and hover tone without turning every translated feed card red.
        className={cn(
          actionTouchClass,
          "whitespace-nowrap font-medium text-text-secondary transition-colors duration-150 ease-standard hover:text-text-primary"
        )}
        onClick={handleToggleOriginal}
        onKeyDown={handleToggleOriginalKeyDown}
        tabIndex={0}
        type="button"
      >
        {label}
      </button>
    );
  };

  const renderErrorIcon = (iconSizeClass = contextIconClass) => {
    if (
      translationErrorKind === "rate-limited" ||
      translationErrorKind === "timeout"
    ) {
      return (
        <ClockIcon
          aria-hidden
          className={cn(
            iconSizeClass,
            "shrink-0",
            translationErrorKind === "rate-limited"
              ? "text-warning-text"
              : "text-text-tertiary"
          )}
        />
      );
    }

    return (
      <ExclamationCircleIcon
        aria-hidden
        className={cn(
          iconSizeClass,
          "shrink-0",
          translationErrorKind === "offline"
            ? "text-warning-text"
            : "text-danger-text"
        )}
      />
    );
  };

  const renderControlContent = () => {
    if (translationFailed) {
      return (
        <div
          className={cn(
            TRANSLATE_ROW_INNER_CLASS,
            "motion-translate-control-in"
          )}
          onClick={handleStopNavigation}
          onPointerDown={handleStopNavigation}
        >
          {renderErrorIcon()}
          <span
            className={cn(
              "min-w-0 truncate text-text-secondary",
              contextLabelClass
            )}
          >
            {errorMessage}
          </span>
          <span
            aria-hidden="true"
            className={cn("text-text-tertiary", contextLabelClass)}
          >
            ·
          </span>
          <button
            aria-label={t("post.translate.buttonAria")}
            className={cn(
              actionTouchClass,
              "gap-x-1 whitespace-nowrap font-medium text-text-primary transition-colors duration-150 ease-standard hover:text-brand-text"
            )}
            onClick={handleRetryTranslation}
            onKeyDown={handleRetryTranslationKeyDown}
            tabIndex={0}
            type="button"
          >
            <ArrowPathIcon
              aria-hidden
              className={cn(contextIconClass, "shrink-0")}
            />
            <span>{t("post.translate.retry")}</span>
          </button>
        </div>
      );
    }

    if (showLoadingState) {
      if (variant === "notification") {
        return null;
      }

      if (variant === "compact") {
        return (
          <div
            aria-busy="true"
            className={TRANSLATE_ROW_INNER_CLASS}
            onClick={handleStopNavigation}
            onPointerDown={handleStopNavigation}
          >
            <LanguageIcon
              aria-hidden
              className="size-icon-xs shrink-0 animate-pulse text-text-secondary motion-reduce:animate-none"
            />
            <span className="sr-only">{t("post.translate.loading")}</span>
          </div>
        );
      }

      return (
        <div
          aria-busy="true"
          className={TRANSLATE_ROW_INNER_CLASS}
          onClick={handleStopNavigation}
          onPointerDown={handleStopNavigation}
        >
          <LanguageIcon
            aria-hidden
            className={cn(
              contextIconClass,
              "shrink-0 animate-pulse text-text-tertiary motion-reduce:animate-none"
            )}
          />
          <span className="animate-pulse text-text-tertiary motion-reduce:animate-none">
            {t("post.translate.loading")}
          </span>
        </div>
      );
    }

    if (translationUnchanged) {
      return null;
    }

    if (!translatedContent) {
      if (reserveSlot) {
        return renderTranslateAction();
      }

      return null;
    }

    if (variant === "compact") {
      return (
        <div
          className={cn(
            TRANSLATE_ROW_INNER_CLASS,
            "motion-translate-control-in"
          )}
          onClick={handleStopNavigation}
          onPointerDown={handleStopNavigation}
        >
          <LanguageIcon
            aria-hidden
            className="size-icon-xs shrink-0 text-text-secondary"
          />
          {renderToggleButton()}
        </div>
      );
    }

    if (variant === "notification") {
      return null;
    }

    return (
      <div
        className={cn(TRANSLATE_ROW_INNER_CLASS, "motion-translate-control-in")}
        onClick={handleStopNavigation}
        onPointerDown={handleStopNavigation}
      >
        <LanguageIcon
          aria-hidden
          className={cn(contextIconClass, "shrink-0 text-text-tertiary")}
        />
        <span
          className={cn(
            "min-w-0 truncate",
            inContextRow ? "leading-tight" : "descender-safe",
            contextLabelClass
          )}
        >
          {renderTranslatedFromLabel()}
        </span>
        <span
          aria-hidden="true"
          className={cn("text-text-tertiary", contextLabelClass)}
        >
          ·
        </span>
        {renderToggleButton()}
      </div>
    );
  };

  if (inHeader) {
    if (sourceLocale === locale || translationUnchanged) {
      return null;
    }

    const headerButtonClass = cn(
      "absolute top-1/2 left-1/2 inline-flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full outline-none",
      "before:absolute before:-inset-1 before:content-[''] focus-visible:bg-surface-hover",
      "transition-colors duration-150 ease-standard hover:bg-surface-hover"
    );
    const headerIconClass = "size-icon-sm shrink-0";
    let headerControl: ReactNode = null;

    if (translationFailed) {
      headerControl = (
        <button
          aria-label={`${errorMessage} ${t("post.translate.retry")}`}
          className={cn(headerButtonClass, "text-text-secondary")}
          onClick={handleRetryTranslation}
          onPointerDown={handleStopNavigation}
          title={`${errorMessage} · ${t("post.translate.retry")}`}
          type="button"
        >
          {renderErrorIcon(headerIconClass)}
        </button>
      );
    } else if (showLoadingState) {
      headerControl = (
        <span
          aria-busy="true"
          className={cn(headerButtonClass, "text-text-tertiary")}
          title={t("post.translate.loading")}
        >
          <LanguageIcon
            aria-hidden
            className={cn(
              headerIconClass,
              "animate-pulse motion-reduce:animate-none"
            )}
          />
          <span className="sr-only">{t("post.translate.loading")}</span>
        </span>
      );
    } else if (translatedContent) {
      const translatedFrom = `${translatedFromParts.before}${translatedFromParts.language}${translatedFromParts.after}`;
      const actionLabel = showOriginal
        ? t("post.translate.showTranslated")
        : t("post.translate.showOriginal");

      headerControl = (
        <button
          aria-label={
            showOriginal
              ? t("post.translate.showTranslatedAria")
              : t("post.translate.showOriginalAria")
          }
          aria-pressed={!showOriginal}
          className={cn(
            headerButtonClass,
            showOriginal
              ? "text-text-tertiary hover:text-text-primary"
              : "text-brand-text"
          )}
          onClick={handleToggleOriginal}
          onPointerDown={handleStopNavigation}
          title={`${translatedFrom} · ${actionLabel}`}
          type="button"
        >
          <LanguageIcon aria-hidden className={headerIconClass} />
        </button>
      );
    } else if (reserveSlot) {
      headerControl = (
        <button
          aria-label={t("post.translate.buttonAria")}
          className={cn(
            headerButtonClass,
            "text-text-tertiary hover:text-text-primary"
          )}
          onClick={handleRetryTranslation}
          onPointerDown={handleStopNavigation}
          title={t("post.translate.button")}
          type="button"
        >
          <LanguageIcon aria-hidden className={headerIconClass} />
        </button>
      );
    }

    if (!headerControl) {
      return null;
    }

    return (
      <>
        {headerControl}
        <span aria-live="polite" className="sr-only">
          {liveMessage}
        </span>
      </>
    );
  }

  const controlContent = renderControlContent();
  const slotClass = cn(
    TRANSLATE_SLOT_CLASS,
    "text-text-secondary",
    inContextRow ? "mb-0 min-w-0 leading-tight" : "descender-safe",
    slotClassName
  );

  const liveRegion = (
    <div aria-live="polite" className="sr-only">
      {liveMessage}
    </div>
  );

  if (sourceLocale === locale || !controlContent) {
    return liveMessage && !inContextRow && sourceLocale !== locale
      ? liveRegion
      : null;
  }

  return (
    <div className={slotClass}>
      {controlContent}
      {liveRegion}
    </div>
  );
};

export default PostTranslateControl;
