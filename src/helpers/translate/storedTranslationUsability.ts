/**
 * Whether a stored translation row may be shown, decided on the client exactly
 * as `isStaleTranslationRow` decides it in the `translate` function. A row read
 * straight from Postgres skips the function, so these rules have to hold here
 * too: anything refused is sent to the function, which re-translates it.
 *
 * Kept free of the request queue so the server-view runtime can use it.
 */

import { decodeHtmlEntities } from "@/helpers/markdownToPlainText";
import { sanitizeUnpairedSurrogates } from "@/helpers/sanitizeUnpairedSurrogates";
import { isSameAsOriginalContent } from "@/helpers/translate/detectPostContentLanguage";
import { hasCollapsedListLines } from "@/helpers/translate/hasCollapsedListLines";
import { hasGluedSentences } from "@/helpers/translate/hasGluedSentences";
import { hasUntranslatedProse } from "@/helpers/translate/hasUntranslatedProse";
import type {
  StoredTranslationRow,
  StoredTranslationRows
} from "@/helpers/translate/storedTranslationLookup";
import type { Locale } from "@/i18n/types";
import { TRANSLATION_PIPELINE_VERSION } from "../../../supabase/functions/_shared/translationConstants";
import { collectSourceTypos } from "../../../supabase/functions/_shared/translationTypos";

export const normalizeTranslatedContent = (translatedContent: string): string =>
  sanitizeUnpairedSurrogates(decodeHtmlEntities(translatedContent));

/**
 * Provider output that still reads as the source text — a degraded run, or a row
 * an older pipeline wrote — is not a translation. Both sides are normalized so
 * an entity only one side spells out (`&#8217;` vs `’`) cannot pass for one, and
 * so a run that only re-flowed whitespace is still recognised as the source: the
 * pipeline joins a soft line break inside a block into a space, so a copied post
 * comes back as `headline url` for a source of `headline\nurl`.
 */
export const isTranslationEqualToSource = (
  translatedContent: string,
  content: string
): boolean =>
  isSameAsOriginalContent(
    normalizeTranslatedContent(translatedContent).replace(/\s+/g, " "),
    normalizeTranslatedContent(content).replace(/\s+/g, " ")
  );

/**
 * The function's `LEGACY_BARE_DOMAIN_REGEX`, without its "is this a real
 * domain" exception. That makes it a superset of `hasLegacyFalseBareDomain`:
 * every pre-v17 row the function would re-translate is refused here too, and a
 * few it would keep go to the function, which then serves them.
 */
const LEGACY_BARE_DOMAIN_REGEX =
  /\b(?!https?:\/\/)(?:[\w-]+\.)+[a-z]{2,}(?:\/[^\s<>"')\]]*)?/i;

export const mayHaveLegacyFalseBareDomain = (content: string): boolean =>
  LEGACY_BARE_DOMAIN_REGEX.test(
    content
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`[^`\n]+`/g, " ")
      .replace(/https?:\/\/\S+/gi, " ")
  );

export const isUsableStoredTranslationRow = (
  row: StoredTranslationRow,
  content: string,
  locale: Locale
): boolean => {
  // A "no translation needed" row is trusted only from the pipeline that wrote it.
  if (row.isNoop) {
    return row.pipelineVersion === TRANSLATION_PIPELINE_VERSION;
  }

  const translated = row.translatedContent;

  if (
    !translated.trim() ||
    isTranslationEqualToSource(translated, content) ||
    hasUntranslatedProse(translated, content, locale) ||
    hasCollapsedListLines(translated, content) ||
    hasGluedSentences(translated)
  ) {
    return false;
  }

  return (
    row.pipelineVersion === TRANSLATION_PIPELINE_VERSION ||
    (collectSourceTypos(content).length === 0 &&
      !mayHaveLegacyFalseBareDomain(content))
  );
};

/** The row the function would serve: the current key first, then legacy keys. */
export const pickUsableStoredTranslation = (
  rows: StoredTranslationRows | undefined,
  content: string,
  locale: Locale
): StoredTranslationRow | null => {
  if (!rows) {
    return null;
  }

  for (const row of [rows.current, ...rows.legacy]) {
    if (row && isUsableStoredTranslationRow(row, content, locale)) {
      return row;
    }
  }

  return null;
};
