/**
 * Browser chrome colour for the `theme-color` meta tag: the sticky top bar
 * fill (`--color-surface-chrome`), so the phone's status bar and the header
 * under it are one surface instead of a grey band over a white bar.
 */
export const THEME_CHROME_HEX = {
  dark: "#131316",
  light: "#ffffff"
} as const;

/**
 * Page canvas behind the app (and the boot splash). Match
 * `--color-surface-canvas` in `src/styles.css` and the boot script in
 * `index.html`.
 */
export const THEME_CANVAS_HEX = {
  dark: "#0f0f12",
  light: "#f2f2f7"
} as const;
