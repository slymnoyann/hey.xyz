import { useRef, useState } from "react";
import { seedLegalPageBootstrap } from "@/helpers/readLegalPageBootstrap";
import { useLocale } from "@/hooks/useLocale";
import type { PageContentSource } from "@/i18n/locales/pages/pageContent";
import type { Locale } from "@/i18n/types";

/**
 * Reads page content for the active locale.
 *
 * Routes preload the locale in the same tick as the component chunk, so this
 * returns synchronously on navigation. A language switch while the page is
 * mounted suspends once (the route Suspense boundary) and then resolves.
 *
 * `load` never rejects — a failure caches English — so throwing its promise
 * cannot loop.
 */
export const usePageContent = <T>(
  source: PageContentSource<T>,
  locale?: Locale
): T => {
  const { locale: activeLocale } = useLocale();
  const targetLocale = locale ?? activeLocale;
  const [, setTick] = useState(0);
  const requestedLocale = useRef<Locale | null>(null);
  seedLegalPageBootstrap(source);

  if (!source.isLoaded(targetLocale)) {
    if (source.preferSyncFallback) {
      if (requestedLocale.current !== targetLocale) {
        requestedLocale.current = targetLocale;
        void source.load(targetLocale).then(() => {
          setTick((tick) => tick + 1);
        });
      }

      return source.get(targetLocale);
    }

    throw source.load(targetLocale);
  }

  return source.get(targetLocale);
};

export default usePageContent;
