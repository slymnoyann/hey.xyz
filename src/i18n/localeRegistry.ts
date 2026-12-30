import { mergeLocaleOverrides } from "@/i18n/mergeLocaleOverrides";
import { loadSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import type { Locale } from "@/i18n/types";

type LocaleMessages = typeof import("@/i18n/locales/en").default;

/**
 * Every catalog, English included, is its own chunk. English used to ship in
 * the entry chunk (~25 KB gzip) for every reader, so a Turkish reader
 * downloaded both catalogs and briefly painted English. The app shell now
 * waits for the reader's catalog before its first render (main.tsx), so no
 * raw keys paint either way.
 */
const registry: Partial<Record<Locale, LocaleMessages>> = {};

/**
 * Base catalog and override diff are independent files, so fetch both in the
 * same tick. Sequential awaits cost two round trips for every non-English
 * locale even though the merge depends on both.
 */
const loadMergedLocale = async (
  base: Promise<{ default: LocaleMessages }>,
  overrides: Promise<{ default: Record<string, unknown> }>
): Promise<LocaleMessages> => {
  const [baseModule, overrideModule] = await Promise.all([base, overrides]);

  return mergeLocaleOverrides(
    baseModule.default,
    overrideModule.default
  ) as LocaleMessages;
};

const localeLoaders: Record<Locale, () => Promise<LocaleMessages>> = {
  de: () =>
    loadMergedLocale(
      import("@/i18n/locales/de"),
      import("@/i18n/overrides/de.json")
    ),
  en: async () => (await import("@/i18n/locales/en")).default,
  es: () =>
    loadMergedLocale(
      import("@/i18n/locales/es"),
      import("@/i18n/overrides/es.json")
    ),
  fr: () =>
    loadMergedLocale(
      import("@/i18n/locales/fr"),
      import("@/i18n/overrides/fr.json")
    ),
  id: () =>
    loadMergedLocale(
      import("@/i18n/locales/id"),
      import("@/i18n/overrides/id.json")
    ),
  ja: () =>
    loadMergedLocale(
      import("@/i18n/locales/ja"),
      import("@/i18n/overrides/ja.json")
    ),
  ms: () =>
    loadMergedLocale(
      import("@/i18n/locales/ms"),
      import("@/i18n/overrides/ms.json")
    ),
  ru: () =>
    loadMergedLocale(
      import("@/i18n/locales/ru"),
      import("@/i18n/overrides/ru.json")
    ),
  ta: () =>
    loadMergedLocale(
      import("@/i18n/locales/ta"),
      import("@/i18n/overrides/ta.json")
    ),
  tr: async () => (await import("@/i18n/locales/tr")).default as LocaleMessages,
  uk: () =>
    loadMergedLocale(
      import("@/i18n/locales/uk"),
      import("@/i18n/overrides/uk.json")
    ),
  vi: () =>
    loadMergedLocale(
      import("@/i18n/locales/vi"),
      import("@/i18n/overrides/vi.json")
    ),
  zh: () =>
    loadMergedLocale(
      import("@/i18n/locales/zh"),
      import("@/i18n/overrides/zh.json")
    )
};

const pendingLoads = new Map<Locale, Promise<LocaleMessages>>();

export const getLoadedLocaleMessages = (
  locale: Locale
): LocaleMessages | undefined => registry[locale];

export const getEnglishMessages = (): LocaleMessages | undefined => registry.en;

export const loadLocaleMessages = (locale: Locale): Promise<LocaleMessages> => {
  const loaded = registry[locale];

  if (loaded) {
    return Promise.resolve(loaded);
  }

  const pending = pendingLoads.get(locale);

  if (pending) {
    return pending;
  }

  const load = Promise.all([
    localeLoaders[locale](),
    loadSuggestedGroupCopy(locale)
  ])
    .then(([messages]) => {
      registry[locale] = messages;
      pendingLoads.delete(locale);
      return messages;
    })
    .catch((error) => {
      pendingLoads.delete(locale);
      throw error;
    });

  pendingLoads.set(locale, load);
  return load;
};

/** Warm English fallback in parallel with the active locale. */
export const ensureEnglishMessages = (): Promise<LocaleMessages> =>
  loadLocaleMessages("en");
