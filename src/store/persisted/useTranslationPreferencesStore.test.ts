import { afterEach, describe, expect, it, vi } from "vitest";
import { Localstorage } from "@/data/storage";

const createLocalStorageMock = () => {
  const entries = new Map<string, string>();

  return {
    getItem: (key: string) => entries.get(key) ?? null,
    removeItem: (key: string) => {
      entries.delete(key);
    },
    setItem: (key: string, value: string) => {
      entries.set(key, value);
    }
  };
};

const loadStore = async () => {
  vi.stubGlobal("localStorage", createLocalStorageMock());

  return import("@/store/persisted/useTranslationPreferencesStore");
};

const seedStoredPreferences = (
  storage: ReturnType<typeof createLocalStorageMock>,
  persisted: Record<string, unknown>,
  version: number
) => {
  vi.stubGlobal("localStorage", storage);
  storage.setItem(
    Localstorage.TranslationPreferencesStore,
    JSON.stringify({ state: persisted, version })
  );

  return import("@/store/persisted/useTranslationPreferencesStore");
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("translation preferences", () => {
  it("auto-translates by default", async () => {
    const { translationPreferencesStore } = await loadStore();
    const state = translationPreferencesStore.getState();

    expect(state.autoTranslate).toBe(true);
    expect(state.neverTranslateFrom).toBeNull();
  });

  it("translates every language by default, browser list included", async () => {
    // "Auto translate is on" must mean every language: a reader whose browser
    // reports English but who chose a Turkish UI still gets English posts
    // translated. Opting out is the reader's choice, not the default.
    const { translationPreferencesStore } = await loadStore();

    expect(translationPreferencesStore.getState().skipKnownLanguages).toBe(
      false
    );
  });

  it("lets the reader skip the languages their browser already reports", async () => {
    const { translationPreferencesStore } = await loadStore();

    translationPreferencesStore.getState().setSkipKnownLanguages(true);

    expect(translationPreferencesStore.getState().skipKnownLanguages).toBe(
      true
    );
  });

  it("resets the old default-on flag in payloads written before the change", async () => {
    // Builds that shipped `skipKnownLanguages: true` as the default wrote that
    // flag for readers who never touched it, so an existing payload cannot be
    // read as an opt-in.
    const storage = createLocalStorageMock();
    const { translationPreferencesStore } = await seedStoredPreferences(
      storage,
      {
        autoTranslate: true,
        neverTranslateFrom: "en",
        skipKnownLanguages: true
      },
      0
    );

    expect(translationPreferencesStore.getState().skipKnownLanguages).toBe(
      false
    );
    expect(translationPreferencesStore.getState().neverTranslateFrom).toBe(
      "en"
    );
  });

  it("keeps the reader's own choice once they have saved one", async () => {
    const storage = createLocalStorageMock();
    const { translationPreferencesStore } = await seedStoredPreferences(
      storage,
      {
        autoTranslate: true,
        neverTranslateFrom: null,
        skipKnownLanguages: true
      },
      1
    );

    expect(translationPreferencesStore.getState().skipKnownLanguages).toBe(
      true
    );
  });

  it("skips the source language on the never-translate list", async () => {
    const { isSourceLanguageSkipped, translationPreferencesStore } =
      await loadStore();

    translationPreferencesStore.setState({ neverTranslateFrom: "en" });

    expect(isSourceLanguageSkipped("en")).toBe(true);
    expect(isSourceLanguageSkipped("en-US")).toBe(true);
    expect(isSourceLanguageSkipped("EN")).toBe(true);
    expect(isSourceLanguageSkipped("ja")).toBe(false);
    expect(isSourceLanguageSkipped(null)).toBe(false);
  });

  it("does nothing while the list is off", async () => {
    const { isSourceLanguageSkipped, translationPreferencesStore } =
      await loadStore();

    translationPreferencesStore.setState({ neverTranslateFrom: null });

    expect(isSourceLanguageSkipped("en")).toBe(false);
  });
});
