/**
 * Mirrors `hasGluedSentences` in the translation cores.
 *
 * A post whose author never put a space after `?` was translated into the same
 * shape ("…bilen var mı?Bu kuşun…"). Rows written before the pipeline repaired
 * that boundary stay in the cache otherwise, and the reader keeps seeing the
 * broken sentence under a "translated" label.
 *
 * Only `?` and `!` count: a period is ambiguous (`U.S.A`, `e.g.`) and would
 * reject perfectly good translations.
 */
const GLUED_SENTENCE_REGEX = /[?!](?=\p{L})/u;

export const hasGluedSentences = (translated: string): boolean =>
  GLUED_SENTENCE_REGEX.test(translated);
