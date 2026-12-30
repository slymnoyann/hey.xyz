import type { Locale } from "@/i18n/types";

/**
 * Bump when a released build wrote verdicts that later builds must not trust —
 * the entry key is the only versioning this cache has. v3 adds the pipeline
 * version to every row, so a translation produced by an older prompt is treated
 * as a miss without throwing the whole cache away.
 *
 * v2 dropped two kinds of poisoned rows: translations written before HTML-entity
 * protection (they hold the source text with a split entity), and skip verdicts
 * recorded for those source echoes, which labelled English posts as "already in
 * your language".
 */
const TRANSLATION_STORAGE_VERSION = "v3";

/**
 * cyrb53: a 53-bit non-cryptographic hash with no async API.
 *
 * The previous djb2 variant produced a 32-bit value, so two of the 2000 cached
 * posts collided about once every 2000 entries — and a collision renders another
 * post's translation. 53 bits keeps the key short (11 base36 chars) at a
 * collision probability no feed can reach.
 */
export const cyrb53 = (value: string, seed = 0): number => {
  let h1 = 0xdead_beef ^ seed;
  let h2 = 0x41c6_ce57 ^ seed;

  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);

    h1 = Math.imul(h1 ^ code, 2_654_435_761);
    h2 = Math.imul(h2 ^ code, 1_597_334_677);
  }

  h1 = Math.imul(h2 ^ (h2 >>> 13), 2_654_435_761);
  h2 = Math.imul(h1 ^ (h1 >>> 16), 1_597_334_677);
  h1 ^= h2 >>> 13;
  h2 ^= h1 >>> 16;
  h1 ^= h2 >>> 13;

  return 4_294_967_296 * (2_097_151 & h2) + (h1 >>> 0);
};

const hashToBase36 = (value: string): string => {
  const hash = cyrb53(value);

  return `${Math.floor(hash / 4_294_967_296).toString(36)}${(
    hash % 4_294_967_296
  )
    .toString(36)
    .padStart(7, "0")}`;
};

/**
 * Identifies a request item. It used to be the full content, which doubled the
 * payload of every batch (a 25k post cost 50k on the wire) and carried the stale
 * `structure-v7` namespace into the id.
 */
export const getTranslationRequestId = (
  content: string,
  locale: Locale
): string => `${locale}:${hashToBase36(`${locale}\u0000${content}`)}`;

export const hashTranslationStorageKey = (
  content: string,
  locale: Locale
): string =>
  `${locale}:${hashToBase36(
    `${TRANSLATION_STORAGE_VERSION}\u0000${locale}\u0000${content.trim()}`
  )}`;
