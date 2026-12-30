import {
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import { Localstorage } from "@/data/storage";
import { syncHeyBootCookies } from "@/helpers/heyBootCookies";
import {
  loadNotoFontsForLocale,
  localeNeedsDeferredNotoFonts
} from "@/helpers/loadNotoFontsForLocale";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { buildHtmlLang } from "@/helpers/seo/hreflang";
import { createTranslator } from "@/i18n/createTranslator";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import {
  getLoadedLocaleMessages,
  loadLocaleMessages
} from "@/i18n/localeRegistry";
import type { Locale } from "@/i18n/types";
import { LocaleContext, type LocaleContextValue } from "./localeContext";

export { LocaleContext, type LocaleContextValue };

interface LocaleProviderProps {
  children: ReactNode;
}

export const LocaleProvider = ({ children }: LocaleProviderProps) => {
  const [locale, setLocaleState] = useState<Locale>(getInitialLocale);
  const [loadedLocaleVersion, setLoadedLocaleVersion] = useState(0);

  useEffect(() => {
    document.documentElement.lang = buildHtmlLang(locale);
    try {
      localStorage.setItem(Localstorage.Locale, locale);
    } catch {
      // Private / restricted WebKit modes can block storage.
    }

    // Sofia Pro + Noto Variable cover Latin/Cyrillic. Tamil needs its own face.
    if (localeNeedsDeferredNotoFonts(locale)) {
      return scheduleIdle(() => void loadNotoFontsForLocale(locale), {
        delayMs: 3500,
        timeoutMs: 8000
      });
    }

    return undefined;
  }, [locale]);

  useEffect(() => {
    let isActive = true;

    const warmLocales = async () => {
      try {
        // Catalogs are complete, so only the active one is needed to render.
        await loadLocaleMessages(locale);

        if (isActive) {
          setLoadedLocaleVersion((version) => version + 1);
        }
      } catch (error) {
        console.error(`Failed to load locale messages for "${locale}"`, error);
      }
    };

    if (getLoadedLocaleMessages(locale)) {
      return;
    }

    void warmLocales();

    return () => {
      isActive = false;
    };
  }, [locale]);

  const setLocale = useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale);
    syncHeyBootCookies({ locale: nextLocale });
  }, []);

  const t = useMemo(
    () => createTranslator(locale),
    [locale, loadedLocaleVersion]
  );

  const value = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t]
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
};

export const useLocale = (): LocaleContextValue => {
  const context = useContext(LocaleContext);

  if (!context) {
    throw new Error("useLocale must be used within a LocaleProvider");
  }

  return context;
};
