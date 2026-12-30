/**
 * Single source of truth for the translation pipeline contract.
 *
 * Both runtimes import this file: the Node dev handler (`server/*`) and the
 * Supabase Edge function (`supabase/functions/translate`). Limits used to be
 * copied into both handlers, so a deployed function could accept a different
 * batch size than the client sent — a 400 that failed every item in the batch.
 * Anything a client can observe belongs here.
 */

/**
 * Version of the translation pipeline (prompt + structure handling). It is
 * stored alongside cached rows instead of being mixed into the content hash so
 * that bumping it never invalidates the whole cache corpus.
 *
 * structure-v12: brand/amount placeholders, per-job sourceLocale, BCP-47 source
 * detection and the CJK character gate. v11 rows keep their (correct) text but
 * can carry a source locale a packed call guessed, so they are labelled from
 * the content instead — see `isStaleTranslationRow`.
 *
 * structure-v13: reply context, per-job glossary and register in the user
 * message, visible-text placeholders, and the meaning checks (length ratio,
 * punctuation shape, script, negation, variant vocabulary, kept terms). Rows
 * written by v12 are still the source text translated once, so they stay valid
 * on the server; the client drops its local copies because a v12 row cannot be
 * re-derived from the new fallbacks.
 *
 * structure-v14: the acceptance rules themselves changed. A statement may now
 * become a question (a request is asked as one in most target languages), and a
 * copied segment is recognised even when the provider re-spelled its
 * placeholders. v13 wrote rows that were half source language on both counts —
 * they are refused by `hasUntranslatedProse` on read and re-translated, and the
 * client drops its local copies so the corrected row is fetched.
 *
 * structure-v15: "$6.3B" is protected as one amount. The tokenizer used to close
 * on `\b`, which never fires between a digit and a letter, so "$6.3B" backtracked
 * to "$6." and the model received `⟦N0⟧3B` with "3B" and the next amount as free
 * text; it answered by copying the headline, and because a soft line break is
 * joined into a space the copied text differed from the source by one byte and
 * shipped as a translation. A link line now also keeps its own newline, and a
 * block that holds nothing but tokens travels verbatim.
 *
 * structure-v16: a source typo that spells a real word is now read as the phrase
 * the author meant ("BRAKING NEWS" was translated as vehicle brakes). Only rows
 * whose source carries one of the known typos are re-translated: everything else
 * written by v15 is still the right sentence, and the corpus is not worth paying
 * for twice.
 *
 * structure-v17: bare-domain URL protection now requires a real TLD and rejects
 * Title-Case words and glued numbered list items (`3.Transfer`, `4.Use`,
 * `10.You`), which used to be frozen as `⟦U0⟧` and left untranslated. Glued
 * line-leading list markers (`3.Transfer`) also get a space before translation.
 * Only pre-v17 rows whose source matched the legacy bare-domain pattern without
 * being a real domain are re-translated.
 */
export const TRANSLATION_PIPELINE_VERSION = "structure-v17";

/**
 * Cache versions that used to be folded into the content hash. Kept so already
 * translated rows stay reachable and never have to be paid for again.
 */
export const LEGACY_TRANSLATION_CACHE_VERSIONS = ["structure-v7"];

export const withLegacyTranslationCacheVersion = (
  content: string,
  version: string
): string => `${content}|${version}`;

/** Items per request. The client queues the same number in one batch. */
export const MAX_BATCH_SIZE = 60;

export const MAX_CONTENT_LENGTH = 25_000;

export const MAX_DEEPSEEK_CONCURRENCY = 5;

export const DEEPSEEK_TIMEOUT_MS = 30_000;
