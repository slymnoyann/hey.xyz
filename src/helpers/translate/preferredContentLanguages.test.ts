import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getPreferredContentLanguages,
  isPreferredContentLanguage,
  resetPreferredContentLanguages
} from "@/helpers/translate/preferredContentLanguages";

const stubLanguages = (languages: string[], language = languages[0]) => {
  vi.stubGlobal("navigator", { language, languages });
  resetPreferredContentLanguages();
};

afterEach(() => {
  vi.unstubAllGlobals();
  resetPreferredContentLanguages();
});

describe("preferred content languages", () => {
  it("collapses regional variants to their primary subtag", () => {
    stubLanguages(["en-US", "en-GB", "tr"]);

    expect(getPreferredContentLanguages()).toEqual(["en", "tr"]);
  });

  it("treats any variant of a known language as known", () => {
    stubLanguages(["en-US", "tr-TR"]);

    expect(isPreferredContentLanguage("en")).toBe(true);
    expect(isPreferredContentLanguage("en-GB")).toBe(true);
    expect(isPreferredContentLanguage("tr")).toBe(true);
    expect(isPreferredContentLanguage("ja")).toBe(false);
  });

  it("never reports an unknown or empty code as known", () => {
    stubLanguages(["tr"]);

    expect(isPreferredContentLanguage(null)).toBe(false);
    expect(isPreferredContentLanguage(undefined)).toBe(false);
    expect(isPreferredContentLanguage("")).toBe(false);
  });

  it("falls back to the single browser language", () => {
    stubLanguages(["de-DE"], "de-AT");

    expect(getPreferredContentLanguages()).toEqual(["de"]);
  });

  it("reads the browser list once per page load", () => {
    stubLanguages(["ja"]);

    expect(getPreferredContentLanguages()).toEqual(["ja"]);
    stubLanguages(["ru"]);
    resetPreferredContentLanguages();

    expect(getPreferredContentLanguages()).toEqual(["ru"]);
  });
});
