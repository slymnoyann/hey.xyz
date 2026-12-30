import type { Locale } from "@/i18n/types";

export interface PageContentSource<T> {
  /** Synchronously readable content; English until the locale file lands. */
  get: (locale: Locale) => T;
  /** Legal page id, when this source can be seeded from the HTML bootstrap. */
  id?: string;
  isLoaded: (locale: Locale) => boolean;
  /** Resolves with the locale content and caches it for the next render. */
  load: (locale: Locale) => Promise<T>;
  /**
   * Legal pages paint the English bundle (or the embedded locale) instead of
   * suspending into an empty route fallback.
   */
  preferSyncFallback?: boolean;
  /** Cache a locale payload already parsed from the same translation JSON. */
  seed: (locale: Locale, content: T) => void;
}

interface CreatePageContentOptions<T> {
  /** English content, bundled statically so a page always renders something. */
  fallback: T;
  id?: string;
  loaders: Record<Locale, () => Promise<T>>;
  /** Applies shape fixes (e.g. legacy sections) before the content is cached. */
  normalize?: (content: T) => T;
  preferSyncFallback?: boolean;
}

/**
 * Per-locale marketing/legal page content.
 *
 * Every page used to import all 13 locale files, so a visitor downloaded the
 * whole legal corpus to read one language. Loaders keep only English in the
 * page chunk; `load` (route preload) fetches the active locale in parallel with
 * the component chunk.
 *
 * A failed load caches English instead of rethrowing. A rejection that stays
 * unhandled would make Suspense retry the same promise on every render, and a
 * legal page must never trap the user behind a loader.
 */
export const createPageContent = <T>({
  fallback,
  id,
  loaders,
  normalize,
  preferSyncFallback = false
}: CreatePageContentOptions<T>): PageContentSource<T> => {
  const cache = new Map<Locale, T>();
  const pending = new Map<Locale, Promise<T>>();

  const settle = (content: T): T => {
    const normalized = normalize ? normalize(content) : content;
    return normalized;
  };

  const load = (locale: Locale): Promise<T> => {
    const cached = cache.get(locale);

    if (cached) {
      return Promise.resolve(cached);
    }

    const inflight = pending.get(locale);

    if (inflight) {
      return inflight;
    }

    const request = loaders[locale]()
      .then((content) => {
        const normalized = settle(content);
        cache.set(locale, normalized);
        pending.delete(locale);
        return normalized;
      })
      .catch((error) => {
        pending.delete(locale);
        console.error(`Failed to load page content for "${locale}"`, error);
        cache.set(locale, settle(fallback));
        return cache.get(locale) as T;
      });

    pending.set(locale, request);
    return request;
  };

  const seed = settle(fallback);
  cache.set("en", seed);

  return {
    get: (locale) => cache.get(locale) ?? seed,
    id,
    isLoaded: (locale) => cache.has(locale),
    load,
    preferSyncFallback,
    seed: (locale, content) => {
      cache.set(locale, settle(content));
    }
  };
};
