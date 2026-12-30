import {
  type KeyboardEvent,
  type MouseEvent,
  memo,
  useCallback,
  useMemo
} from "react";
import { useNavigate } from "react-router";
import { Caption, Text } from "@/components/Shared/UI/Typography";
import { toUtcDayKey } from "@/helpers/analytics/accountAnalyticsRange";
import type { AnalyticsPostSort } from "@/helpers/analytics/buildAccountAnalytics";
import { formatAnalyticsDayLabel } from "@/helpers/analytics/formatAnalyticsDay";
import cn from "@/helpers/cn";
import { INTERACTIVE_CURSOR_CLASS } from "@/helpers/designSystem";
import { formatDisplayCount } from "@/helpers/formatDisplayCount";
import getPostData from "@/helpers/getPostData";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import {
  markdownToPlainText,
  truncatePlainTextForShare
} from "@/helpers/markdownToPlainText";
import { resolveTargetPostFromAny } from "@/helpers/postHelpers";
import { shouldIgnorePostNavigationClick } from "@/helpers/shouldIgnorePostNavigationClick";
import type { AccountAnalyticsPost } from "@/hooks/useAccountAnalytics";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { AccountAnalyticsPageContent } from "@/i18n/locales/pages/accountAnalytics";
import type { Locale } from "@/i18n/types";

/** Mirrors the feed body clamp so a long post cannot stretch the list. */
const PREVIEW_LINE_CLAMP_CLASS = "line-clamp-2";
const PREVIEW_MAX_LENGTH = 200;

interface AnalyticsPostRowProps {
  content: AccountAnalyticsPageContent["posts"];
  /** Count is still being computed, so show a placeholder instead of a false 0. */
  isCountPending?: boolean;
  locale: Locale;
  post: AccountAnalyticsPost;
  sort: AnalyticsPostSort;
}

const AnalyticsPostRow = ({
  content,
  isCountPending = false,
  locale,
  post,
  sort
}: AnalyticsPostRowProps) => {
  const navigate = useNavigate();
  const target = resolveTargetPostFromAny(post.post);
  const postData = useMemo(
    () => getPostData(target?.metadata),
    [target?.metadata]
  );

  const postContent = postData?.content ?? "";
  const articleTitle =
    target?.metadata?.__typename === "ArticleMetadata" && postData?.title
      ? postData.title
      : null;
  const hasContent = postContent.trim().length > 0;
  const dayKey =
    post.timestampMs == null ? null : toUtcDayKey(new Date(post.timestampMs));
  const dateLabel = dayKey ? formatAnalyticsDayLabel(dayKey, locale) : "";
  const viewsLabel = formatTranslation(content.rangeViews, {
    count: formatDisplayCount(post.rangeCount)
  });

  const engagementsLabel = formatTranslation(content.engagements, {
    count: formatDisplayCount(post.engagements)
  });
  const rateText =
    post.engagementRate === null
      ? ""
      : formatLocaleNumber(
          post.engagementRate,
          { maximumFractionDigits: 1, style: "percent" },
          locale
        );
  const rateLabel = rateText
    ? formatTranslation(content.rate, { rate: rateText })
    : "";
  // The measure the list is sorted by is the big number; the rest go below.
  const metricValue =
    sort === "views"
      ? isCountPending
        ? "—"
        : formatDisplayCount(post.rangeCount)
      : sort === "engagements"
        ? formatDisplayCount(post.engagements)
        : rateText || "—";
  const metaLabel = [
    dateLabel,
    sort === "views" || isCountPending ? "" : viewsLabel,
    sort === "engagements" ? "" : engagementsLabel,
    sort === "rate" ? "" : rateLabel
  ]
    .filter(Boolean)
    .join(" · ");

  const previewText = useMemo(
    () =>
      truncatePlainTextForShare(
        markdownToPlainText(postContent || articleTitle || ""),
        PREVIEW_MAX_LENGTH
      ),
    [articleTitle, postContent]
  );
  const rowAriaLabel = [previewText, metaLabel, viewsLabel]
    .filter(Boolean)
    .join(", ");

  const handleNavigate = useCallback(() => {
    if (!target?.slug) {
      return;
    }

    navigate(`/posts/${target.slug}`);
  }, [navigate, target?.slug]);

  const handleClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (shouldIgnorePostNavigationClick(event.target)) {
        return;
      }

      if (window.getSelection()?.toString().length) {
        return;
      }

      handleNavigate();
    },
    [handleNavigate]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }

      if (shouldIgnorePostNavigationClick(event.target)) {
        return;
      }

      event.preventDefault();
      handleNavigate();
    },
    [handleNavigate]
  );

  return (
    // Mirrors the feed row: a focusable <article> instead of an anchor.
    <article
      aria-label={rowAriaLabel}
      className={cn(
        INTERACTIVE_CURSOR_CLASS,
        "flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover sm:px-5"
      )}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the row must be keyboard-reachable, like a feed row.
      tabIndex={0}
    >
      <div className="min-w-0 flex-1 space-y-1">
        {articleTitle ? (
          <Text className="line-clamp-2 font-semibold">{articleTitle}</Text>
        ) : null}
        {hasContent ? (
          <p
            className={cn(
              "descender-safe break-words text-sm text-text-primary",
              PREVIEW_LINE_CLAMP_CLASS
            )}
          >
            {previewText}
          </p>
        ) : null}
        {hasContent || articleTitle ? (
          <Caption>{metaLabel}</Caption>
        ) : (
          <Text className="line-clamp-2">{metaLabel}</Text>
        )}
      </div>
      <span className="flex shrink-0 flex-col items-end gap-1 pt-0.5 text-right">
        <span className="font-semibold text-base text-text-primary tabular-nums leading-none">
          {metricValue}
        </span>
        <span className="text-text-secondary text-xs">
          {content.sorts[sort]}
        </span>
      </span>
    </article>
  );
};

export default memo(AnalyticsPostRow);
