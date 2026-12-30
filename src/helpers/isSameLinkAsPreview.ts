import { extractExternalUrls } from "@/helpers/extractFirstExternalUrl";
import { getExternalLinkDisplayParts } from "@/helpers/getExternalLinkDisplayParts";

const SOURCE_LABEL_LINE = /^(?:source|kaynak)\s*:/i;

const linkComparisonKey = (raw: string): string | null => {
  const parts = getExternalLinkDisplayParts(raw);
  if (!parts) {
    return null;
  }

  const path = parts.pathQueryHash.replace(/\/$/, "");

  return `${parts.hostname.toLowerCase()}${path.toLowerCase()}`;
};

export const isSameLinkAsPreview = (
  link: string,
  previewUrl: string | null | undefined
): boolean => {
  if (!previewUrl?.trim() || !link.trim()) {
    return false;
  }

  const linkKey = linkComparisonKey(link);
  const previewKey = linkComparisonKey(previewUrl);

  if (!linkKey || !previewKey) {
    return false;
  }

  return linkKey === previewKey;
};

const hasMeaningfulText = (value: string): boolean =>
  value.replace(/[\s*_~`>"'()[\]{}.,;:!?/\\#-]+/g, "").length > 0;

const trimTrailingUrlPunctuation = (value: string): string =>
  value.replace(/[.,;:!?)]+$/g, "");

interface UrlSpan {
  end: number;
  start: number;
  value: string;
}

const collectUrlSpans = (content: string): UrlSpan[] => {
  const spans: UrlSpan[] = [];
  const urls = extractExternalUrls(content);

  for (const url of urls) {
    const bare = url.replace(/^https?:\/\//i, "");
    const candidates = [url, bare];

    for (const candidate of candidates) {
      let fromIndex = 0;

      while (fromIndex < content.length) {
        const start = content.indexOf(candidate, fromIndex);
        if (start === -1) {
          break;
        }

        const end = start + candidate.length;
        const alreadyCovered = spans.some(
          (span) => start < span.end && end > span.start
        );

        if (!alreadyCovered) {
          spans.push({
            end,
            start,
            value: trimTrailingUrlPunctuation(content.slice(start, end))
          });
        }

        fromIndex = end;
      }
    }
  }

  return spans.sort((left, right) => left.start - right.start);
};

const previousNonEmptyLine = (content: string, lineStart: number): string => {
  let cursor = lineStart - 1;

  while (cursor >= 0 && content[cursor] === "\n") {
    cursor -= 1;
  }

  if (cursor < 0) {
    return "";
  }

  const end = cursor + 1;
  const start = content.lastIndexOf("\n", cursor) + 1;

  return content.slice(start, end).trim();
};

/** True when the preview URL is not mid-sentence prose (own line / trailing / Source). */
export const isStandalonePreviewLink = (
  content: string,
  link: string
): boolean => {
  const linkKey = linkComparisonKey(link);
  if (!linkKey || !content.trim()) {
    return false;
  }

  const spans = collectUrlSpans(content).filter(
    (span) => linkComparisonKey(span.value) === linkKey
  );

  if (!spans.length) {
    return false;
  }

  let hasMidSentence = false;
  let hasStandalone = false;

  for (const span of spans) {
    const lineStart = content.lastIndexOf("\n", span.start - 1) + 1;
    const nextNewline = content.indexOf("\n", span.end);
    const lineEnd = nextNewline === -1 ? content.length : nextNewline;
    const before = content.slice(lineStart, span.start);
    const after = content.slice(span.end, lineEnd);
    const meaningfulBefore = hasMeaningfulText(before);
    const meaningfulAfter = hasMeaningfulText(after);

    if (meaningfulBefore && meaningfulAfter) {
      hasMidSentence = true;
      continue;
    }

    if (!meaningfulBefore && !meaningfulAfter) {
      hasStandalone = true;
      continue;
    }

    const restAfterMatch = content.slice(span.end);
    const isTrailingInContent = !hasMeaningfulText(restAfterMatch);
    const priorLine = previousNonEmptyLine(content, lineStart);
    const followsSourceLabel = SOURCE_LABEL_LINE.test(priorLine);

    if (isTrailingInContent || followsSourceLabel) {
      hasStandalone = true;
    }
  }

  if (hasMidSentence) {
    return false;
  }

  return hasStandalone;
};

/** Hide standalone URLs that duplicate the link preview card below the post. */
export const shouldHideInlinePreviewLink = (
  content: string,
  link: string,
  previewUrl: string | null | undefined
): boolean => {
  if (!isSameLinkAsPreview(link, previewUrl)) {
    return false;
  }

  return isStandalonePreviewLink(content, link);
};

/**
 * The text as the reader sees it once the link at its end has become the card:
 * what counts lines must not count that link and the blank line before it. They
 * put "Show more" under texts that were already whole.
 */
export const withoutPreviewLink = (
  content: string,
  previewUrl: string | null | undefined
): string => {
  const last = previewUrl ? collectUrlSpans(content).at(-1) : undefined;

  return last &&
    !hasMeaningfulText(content.slice(last.end)) &&
    shouldHideInlinePreviewLink(content, last.value, previewUrl)
    ? content.slice(0, last.start).trimEnd()
    : content;
};
