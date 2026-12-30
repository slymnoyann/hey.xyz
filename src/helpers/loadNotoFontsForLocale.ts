import type { Locale } from "@/i18n/types";

const loadedKeys = new Set<string>();

const loadCss = async (
  key: string,
  importer: () => Promise<unknown>
): Promise<void> => {
  if (loadedKeys.has(key)) {
    return;
  }

  loadedKeys.add(key);
  await importer();
};

const loadNotoSansTamil = async (): Promise<void> => {
  await Promise.all([
    loadCss(
      "ta-400",
      () => import("@fontsource/noto-sans-tamil/tamil-400.css")
    ),
    // 600 is the UI's medium/semibold weight (`--font-weight-medium`). Without
    // it every tab, button and name asked for 600 and got the 700 file, so
    // Tamil read heavier than every other language.
    loadCss(
      "ta-600",
      () => import("@fontsource/noto-sans-tamil/tamil-600.css")
    ),
    loadCss("ta-700", () => import("@fontsource/noto-sans-tamil/tamil-700.css"))
  ]);
};

/**
 * Load script faces for the active UI locale.
 *
 * Japanese and Chinese no longer ship webfonts. CJK is a large-glyph-set script
 * and every target platform already has a high-quality face, so `styles.css`
 * lists the native stacks (`Hiragino Sans`, `Yu Gothic UI`, `PingFang SC`,
 * `Microsoft YaHei`, `Noto Sans CJK …`) instead of downloading 10 MB of
 * Noto subsets. Tamil stays: Windows and older Android builds do not reliably
 * include a Tamil face, and the package is only three small woff2 files (400, 600, 700).
 */
export const loadNotoFontsForLocale = async (locale: Locale): Promise<void> => {
  if (locale === "ta") {
    await loadNotoSansTamil();
  }
};

/** True when the locale needs a face beyond Sofia Pro + variable Noto in font.css. */
export const localeNeedsDeferredNotoFonts = (locale: Locale): boolean =>
  locale === "ta";

export default loadNotoFontsForLocale;
