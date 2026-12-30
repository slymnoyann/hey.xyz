import { DEFAULT_LOCALE } from "@/i18n/config";
import type { Locale } from "@/i18n/types";

/**
 * The locale a server render assumes, taken from the request's
 * `Accept-Language` by the server entry. In the browser the locale still comes
 * from the saved choice or `navigator.languages`; the guard shows server
 * markup only when that resolves to the same locale.
 */
let serverLocale: Locale | null = null;

export const setServerRenderLocale = (locale: Locale | null): void => {
  serverLocale = locale;
};

/**
 * Module-scope warmups (page copy loaders) may ask before any render starts;
 * they get the default locale. Every render sets the locale first.
 */
export const readServerRenderLocale = (): Locale =>
  serverLocale ?? DEFAULT_LOCALE;
