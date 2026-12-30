import { Localstorage } from "@/data/storage";
import { readServerRenderLocale } from "@/helpers/ssr/serverLocale";
import {
  isServerRenderInProgress,
  readStorageForRender
} from "@/helpers/ssr/serverStorage";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { isLocale } from "@/i18n/isLocale";
import type { Locale } from "@/i18n/types";

const mapBrowserLanguage = (tag: string): Locale | null => {
  const lower = tag.toLowerCase();

  if (lower.startsWith("zh")) {
    return "zh";
  }

  const base = lower.split("-")[0];
  return isLocale(base) ? base : null;
};

const getBrowserLocale = (): Locale | null => {
  if (typeof navigator === "undefined") {
    return null;
  }

  const languages =
    navigator.languages?.length > 0
      ? [...navigator.languages]
      : navigator.language
        ? [navigator.language]
        : [];

  for (const language of languages) {
    const mapped = mapBrowserLanguage(language);
    if (mapped) {
      return mapped;
    }
  }

  return null;
};

export const getInitialLocale = (): Locale => {
  // Server render: the request's locale, for a visitor with no saved choice
  // (the saved key is recorded as absent and checked before paint).
  if (isServerRenderInProgress()) {
    readStorageForRender(Localstorage.Locale);
    return readServerRenderLocale();
  }

  // Explicit ?tl={locale} (Reddit-style translated landing URLs) takes priority
  // so React boots in the exact language the server rendered for SEO/handoff.
  if (typeof window !== "undefined") {
    try {
      const tl = new URLSearchParams(window.location.search)
        .get("tl")
        ?.trim()
        .toLowerCase();
      if (tl && isLocale(tl)) {
        return tl;
      }
    } catch {
      // Malformed search string; fall through to stored/browser locale.
    }
  }

  try {
    const saved = localStorage.getItem(Localstorage.Locale);

    if (isLocale(saved)) {
      return saved;
    }
  } catch {
    // Private / restricted WebKit modes can block storage.
  }

  return getBrowserLocale() ?? DEFAULT_LOCALE;
};
