import hiddenProfilePages from "@/data/hiddenProfilePages.json";

/** Handles are case-insensitive and may be written with a leading `@`. */
const normalizeHandle = (value: string): string =>
  value.trim().replace(/^@/, "").toLowerCase();

/**
 * Profile pages that answer 404 for every reader.
 *
 * The list lives in `src/data/hiddenProfilePages.json` because three runtimes
 * need it: this module for an in-app navigation, `public/og/profile.php` for a
 * request to `/u/<handle>` (that is the one that returns a real 404 to a
 * crawler) and `script/generateSitemap.mjs`, since a 404 must not be
 * advertised. PHP cannot read `src/` once the site is deployed, so it keeps a
 * one-line mirror in `public/og/hiddenProfilePages.inc.php`;
 * `hiddenProfilePages.test.ts` fails when the two lists drift.
 */
const HIDDEN_PROFILE_HANDLES = new Set(
  hiddenProfilePages.hiddenProfileHandles.map(normalizeHandle)
);

export const isHiddenProfileHandle = (
  username: string | null | undefined
): boolean =>
  typeof username === "string" &&
  username.length > 0 &&
  HIDDEN_PROFILE_HANDLES.has(normalizeHandle(username));
