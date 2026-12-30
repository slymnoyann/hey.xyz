import { decodeHtmlEntities } from "@/helpers/markdownToPlainText";
import {
  detectPostContentLanguage,
  hasTranslatableText
} from "@/helpers/translate/detectPostContentLanguage";
import { isLabelList } from "@/helpers/translate/isLabelList";
import { isProseLikePostContent } from "@/helpers/translate/isProseLikePostContent";
import type { Locale } from "@/i18n/types";

/**
 * Mirrors `hasUntranslatedProse` in the translation cores.
 *
 * The server falls back to the source text for any paragraph whose translation
 * fails a check, which used to leave a post reading half Turkish and half
 * English under a "translated from English" label — and because the mixed text
 * differs from the source, nothing downstream noticed. A paragraph that matches
 * a source paragraph verbatim, is long enough to be prose and carries no signal
 * of the reader's language is untranslated text, not a translation.
 *
 * The client keeps this verdict too: rows written by an older build are already
 * in IndexedDB, and they must not render as translated while the server-side
 * check only protects fresh reads.
 */
const PARAGRAPH_SEPARATOR_REGEX = /\n{2,}/;

/** Entities are decoded on both sides so `&#8217;` and `’` compare equal. */
const normalizeComparableText = (value: string): string =>
  decodeHtmlEntities(value).replace(/\s+/g, " ").trim();

export const hasUntranslatedProse = (
  translated: string,
  source: string,
  targetLocale: Locale
): boolean => {
  if (!translated) {
    return false;
  }

  const sourceParagraphs = new Set(
    source
      .split(PARAGRAPH_SEPARATOR_REGEX)
      .map(normalizeComparableText)
      .filter(Boolean)
  );

  return translated.split(PARAGRAPH_SEPARATOR_REGEX).some((paragraph) => {
    const comparable = normalizeComparableText(paragraph);

    if (!comparable || !sourceParagraphs.has(comparable)) {
      return false;
    }

    // A fenced code block is never translated, so shipping it as written is
    // the contract, not a missing paragraph.
    if (comparable.startsWith("```")) {
      return false;
    }

    if (!hasTranslatableText(comparable)) {
      return false;
    }

    // A bilingual post legitimately repeats a paragraph already written in the
    // reader's language; only source-language prose is a failure.
    if (detectPostContentLanguage(comparable) === targetLocale) {
      return false;
    }

    // A bullet list of brand names ships as written, so mirror the core and read
    // it as translated. Checked on the raw paragraph: `comparable` collapses the
    // line breaks that make it a list.
    if (isLabelList(paragraph)) {
      return false;
    }

    return isProseLikePostContent(comparable);
  });
};
