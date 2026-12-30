import {
  CUSTOM_EMOJI_SHORTCODE_PATTERN,
  getCustomEmojiByAlias,
  mayContainCustomEmoji,
  restoreCustomEmojiAltText
} from "@/helpers/emojis/customEmojis";
import { sanitizeUnpairedSurrogates } from "@/helpers/sanitizeUnpairedSurrogates";

const stripMarkdownAutolinkBrackets = (content: string): string =>
  content.replace(/<(https?:\/\/[^>\s]+)>/gi, "$1");

const stripMarkdownInline = (content: string): string =>
  content
    .replace(/```[^\n]*\n?([\s\S]*?)```/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*\*([^*\n]+?)\*\*\*/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/(^|[^\p{L}\p{N}_])__([^_\n]+?)__(?=[^\p{L}\p{N}_]|$)/gu, "$1$2")
    .replace(/(^|[^\p{L}\p{N}_])_([^_\n]+?)_(?=[^\p{L}\p{N}_]|$)/gu, "$1$2")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/`([^`]+)`/g, "$1");

const stripMarkdownBlocks = (content: string): string =>
  content
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s+/gm, "")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "");

const collapseWhitespace = (value: string): string =>
  value.replace(/\s+/g, " ").trim();

/** Drop CommonMark backslash escapes (`\#tag` → `#tag`) from share / SEO text. */
const unescapeMarkdownPunctuation = (value: string): string =>
  value.replace(/\\([!-/:-@[-`{-~])/g, "$1");

const codePointFromMatch = (
  match: string,
  raw: string,
  radix: number
): string => {
  const code = Number.parseInt(raw, radix);

  if (!Number.isFinite(code)) {
    return match;
  }

  if (code >= 0xd800 && code <= 0xdfff) {
    return "";
  }

  try {
    return String.fromCodePoint(code);
  } catch {
    return match;
  }
};

/**
 * Decode common HTML entities left in Lens/post/translation content
 * (e.g. `&#x20;`, and broken translator output like `#x20;` or `& #8217;`).
 */
export const decodeHtmlEntities = (value: string): string => {
  if (!value.includes("&") && !/#x[\da-f]+;/i.test(value)) {
    return value;
  }

  return (
    value
      // Translators break entities by spacing the ampersand (`& #8217;`) or by
      // escaping it (`&amp;#8217;`). Rejoin those, then decode normally.
      .replace(/&\s*(?:amp\s*;)?\s*#(x?[\da-f]+);/gi, "&#$1;")
      .replace(/&#x([\da-f]+);/gi, (match, hex: string) =>
        codePointFromMatch(match, hex, 16)
      )
      // Translators sometimes drop the leading `&` (`&#x20;` → `#x20;`).
      .replace(/(?<!&)#x([\da-f]+);/gi, (match, hex: string) =>
        codePointFromMatch(match, hex, 16)
      )
      .replace(/&#(\d+);/g, (match, dec: string) =>
        codePointFromMatch(match, dec, 10)
      )
      .replace(/&nbsp;/gi, " ")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
  );
};

/** Remove known custom emoji shortcodes from plain-text SEO / share strings. */
const stripCustomEmojiShortcodes = (content: string): string => {
  if (!mayContainCustomEmoji(content)) {
    return content;
  }

  // Pasted alt text (`pink-blossom`) is the sticker too, not prose.
  const normalized = restoreCustomEmojiAltText(
    content.replace(/\\_/g, "_").replace(/\uFF1A/g, ":")
  );

  return normalized.replace(CUSTOM_EMOJI_SHORTCODE_PATTERN, (match, alias) =>
    getCustomEmojiByAlias(alias as string) ? "" : match
  );
};

/**
 * The same post bodies are flattened by the feed filters, link previews,
 * language detection and share text, several times per render. The result is
 * a pure function of the string, so keep the last few hundred.
 */
const PLAIN_TEXT_CACHE_LIMIT = 400;
const plainTextCache = new Map<string, string>();

export const markdownToPlainText = (markdown: string): string => {
  if (!markdown.trim()) {
    return "";
  }

  const cached = plainTextCache.get(markdown);

  if (cached !== undefined) {
    return cached;
  }

  const plain = convertMarkdownToPlainText(markdown);

  if (plainTextCache.size >= PLAIN_TEXT_CACHE_LIMIT) {
    const oldest = plainTextCache.keys().next().value;

    if (oldest !== undefined) {
      plainTextCache.delete(oldest);
    }
  }

  plainTextCache.set(markdown, plain);

  return plain;
};

const stripMarkdownCore = (markdown: string): string => {
  // Shortcodes go first: `:pink_blossom::pink_blossom:` holds `_…_`, which the
  // emphasis pass would eat, leaving `:pinkblossom:` in titles. The second
  // pass catches stickers stored as images (`![pink-blossom](…)` → alt text).
  const decoded = stripCustomEmojiShortcodes(
    sanitizeUnpairedSurrogates(decodeHtmlEntities(markdown))
  );
  const plain = stripMarkdownBlocks(
    stripMarkdownInline(stripMarkdownAutolinkBrackets(decoded))
  );

  return stripCustomEmojiShortcodes(unescapeMarkdownPunctuation(plain));
};

const convertMarkdownToPlainText = (markdown: string): string =>
  collapseWhitespace(stripMarkdownCore(markdown));

/**
 * Strip markdown syntax for multi-line plain text UI surfaces (copy text,
 * shimmers, pending rows) while keeping line breaks intact.
 */
export const markdownToReadableText = (markdown: string): string => {
  if (!markdown.trim()) {
    return "";
  }

  return stripMarkdownCore(markdown)
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

const graphemeSegmenter =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

const adjustEndToAvoidGraphemeSplit = (text: string, end: number): number => {
  if (end <= 0 || end >= text.length) {
    return end;
  }

  if (graphemeSegmenter) {
    let safeEnd = 0;

    for (const { index, segment } of graphemeSegmenter.segment(text)) {
      const nextEnd = index + segment.length;

      if (nextEnd > end) {
        break;
      }

      safeEnd = nextEnd;
    }

    if (safeEnd > 0) {
      return safeEnd;
    }
  }

  const codeUnit = text.charCodeAt(end - 1);
  // Do not leave a lone high surrogate at the cut boundary.
  if (codeUnit >= 0xd800 && codeUnit <= 0xdbff) {
    return end - 1;
  }

  return end;
};

export const truncatePlainTextForShare = (
  text: string,
  maxLength = 200
): string => {
  if (text.length <= maxLength) {
    return text;
  }

  const end = adjustEndToAvoidGraphemeSplit(text, maxLength);
  const slice = text.slice(0, end);
  const lastSpace = slice.lastIndexOf(" ");
  const truncated =
    lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice;

  return `${truncated.trim()}…`;
};
