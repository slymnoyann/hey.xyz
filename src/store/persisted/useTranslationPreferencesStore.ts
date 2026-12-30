import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

/**
 * `neverTranslateFrom` holds a primary language subtag ("en", "ja"), not a full
 * BCP-47 tag: the gate only ever resolves a primary subtag, so a stored "pt-BR"
 * would never match and the setting would silently do nothing.
 */
interface State {
  autoTranslate: boolean;
  neverTranslateFrom: string | null;
  setAutoTranslate: (autoTranslate: boolean) => void;
  setNeverTranslateFrom: (language: string | null) => void;
  setSkipKnownLanguages: (skipKnownLanguages: boolean) => void;
  /**
   * Skip posts written in a language the browser already reports. Off by
   * default: a reader whose browser lists English but who chose a Turkish UI
   * still wants those posts translated, and "auto translate is on" has to mean
   * every language rather than every language except the browser's. The toggle
   * stays for readers who would rather not spend a call on text they read.
   */
  skipKnownLanguages: boolean;
}

/**
 * `skipKnownLanguages` used to default to on, so every payload written by that
 * build carries `true` — whether the reader chose it or simply never touched the
 * setting (any other toggle persisted the whole object). The two cases are
 * indistinguishable in storage, so the only way to ship "off by default" for
 * readers who already have a payload is to reset the flag once, on version
 * mismatch. From version 1 on, the reader's own choice is what persists.
 */
const PERSIST_VERSION = 1;

const migrateTranslationPreferences = (persistedState: unknown): State => {
  const previous = (persistedState ?? {}) as Partial<State>;

  return { ...previous, skipKnownLanguages: false } as State;
};

const { store: translationPreferencesStore, useStore } =
  createPersistedTrackedStore<State>(
    (set) => ({
      autoTranslate: true,
      neverTranslateFrom: null,
      setAutoTranslate: (autoTranslate) => set(() => ({ autoTranslate })),
      setNeverTranslateFrom: (language) =>
        set(() => ({ neverTranslateFrom: language })),
      setSkipKnownLanguages: (skipKnownLanguages) =>
        set(() => ({ skipKnownLanguages })),
      skipKnownLanguages: false
    }),
    {
      migrate: migrateTranslationPreferences,
      name: Localstorage.TranslationPreferencesStore,
      version: PERSIST_VERSION
    }
  );

const getPrimarySubtag = (code: string): string =>
  code.trim().toLowerCase().split("-")[0];

/** Auto-translation is on by default; turning it off leaves the manual button. */
export const isAutoTranslationDisabled = (): boolean =>
  !translationPreferencesStore.getState().autoTranslate;

/**
 * True when this source language is on the "never translate from" list.
 *
 * Checked both before the request (on the locally detected language) and after
 * it (on the language the server reported), because short posts detect as
 * unknown and would otherwise slip past the preference.
 */
export const isSourceLanguageSkipped = (
  sourceLanguage: string | null | undefined
): boolean => {
  const { neverTranslateFrom } = translationPreferencesStore.getState();

  if (!(sourceLanguage && neverTranslateFrom)) {
    return false;
  }

  return getPrimarySubtag(sourceLanguage) === neverTranslateFrom;
};

export { translationPreferencesStore, useStore as useTranslationPreferences };
