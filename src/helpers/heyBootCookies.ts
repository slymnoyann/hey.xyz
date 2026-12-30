import { Localstorage } from "@/data/storage";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

const writeCookie = (
  name: string,
  value: string,
  maxAge = COOKIE_MAX_AGE_SECONDS
): void => {
  if (typeof document === "undefined") {
    return;
  }

  // biome-ignore lint/suspicious/noDocumentCookie: PHP boot hint, not a token
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
};

const clearCookie = (name: string): void => {
  writeCookie(name, "", 0);
};

/** Non-sensitive boot hints for PHP (theme / locale / signed-in flag only). */
export const syncHeyBootCookies = ({
  hasSession,
  locale,
  themePreference
}: {
  hasSession?: boolean;
  locale?: string;
  themePreference?: string;
} = {}): void => {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (typeof themePreference === "string" && themePreference.length > 0) {
      writeCookie("hey_theme", themePreference);
    } else {
      const savedTheme = localStorage.getItem("theme");
      if (
        savedTheme === "light" ||
        savedTheme === "dark" ||
        savedTheme === "system"
      ) {
        writeCookie("hey_theme", savedTheme);
      }
    }

    if (typeof locale === "string" && locale.length > 0) {
      writeCookie("hey_locale", locale);
    } else {
      const savedLocale = localStorage.getItem(Localstorage.Locale);
      if (savedLocale) {
        writeCookie("hey_locale", savedLocale);
      }
    }

    let signedIn = hasSession;

    if (signedIn === undefined) {
      const raw = localStorage.getItem(Localstorage.AuthStore);
      signedIn = Boolean(
        raw?.includes('"accessToken"') && !raw.includes('"accessToken":null')
      );
    }

    if (signedIn) {
      writeCookie("hey_auth", "1");
    } else {
      clearCookie("hey_auth");
    }
  } catch {
    //
  }
};

export default syncHeyBootCookies;
