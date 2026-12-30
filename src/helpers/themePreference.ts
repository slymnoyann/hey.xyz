import { readServerMediaQuery } from "@/helpers/ssr/serverMediaQueries";
import { isServerRenderInProgress } from "@/helpers/ssr/serverStorage";
import { THEME_CANVAS_HEX, THEME_CHROME_HEX } from "@/helpers/themeCanvas";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const DEFAULT_THEME_PREFERENCE: ThemePreference = "system";

export const isThemePreference = (
  value: string | null
): value is ThemePreference =>
  value === "light" || value === "dark" || value === "system";

export const resolveThemePreference = (
  preference: ThemePreference
): ResolvedTheme => {
  if (preference !== "system") {
    return preference;
  }

  if (typeof window === "undefined") {
    // Server render: answered from the assumed device and recorded, so the
    // page is shown only to readers whose system scheme matches it. Outside
    // a render (tests, tooling) it stays "light", as before.
    if (!isServerRenderInProgress()) {
      return "light";
    }

    return readServerMediaQuery("(prefers-color-scheme: dark)")
      ? "dark"
      : "light";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

/**
 * Paint the resolved theme. The page canvas and the browser chrome are two
 * different surfaces: the canvas sits behind content, while `theme-color` must
 * match the sticky header so iOS does not draw a grey bar above a white one.
 */
export const applyResolvedTheme = (theme: ResolvedTheme): void => {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(theme);
  root.style.colorScheme = theme;
  root.style.setProperty("--hey-boot-bg", THEME_CANVAS_HEX[theme]);
  // Chrome Android picks the tag whose `media` matches the OS scheme, not the
  // theme the app resolved. Drop the media query so an explicit light choice
  // gets a white toolbar even when the system is dark.
  for (const tag of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]'
  )) {
    tag.removeAttribute("media");
    tag.setAttribute("content", THEME_CHROME_HEX[theme]);
  }
};
