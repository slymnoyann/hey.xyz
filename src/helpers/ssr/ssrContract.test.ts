import { afterEach, describe, expect, test, vi } from "vitest";
import {
  ASSUMED_VIEWPORTS,
  beginServerMediaRecording,
  endServerMediaRecording,
  evaluateMediaQuery,
  readServerMediaQuery
} from "@/helpers/ssr/serverMediaQueries";
import {
  beginServerStorageRecording,
  endServerStorageRecording,
  readStorageForRender
} from "@/helpers/ssr/serverStorage";
import {
  beginServerVisibilityRecording,
  endServerVisibilityRecording,
  readServerVisibility
} from "@/helpers/ssr/serverVisibility";

afterEach(() => {
  endServerMediaRecording();
  endServerStorageRecording();
  endServerVisibilityRecording();
  vi.unstubAllGlobals();
});

describe("evaluateMediaQuery", () => {
  const { desktop, mobile } = ASSUMED_VIEWPORTS;

  test("answers the width queries the app uses", () => {
    expect(evaluateMediaQuery("(max-width: 767px)", mobile)).toBe(true);
    expect(evaluateMediaQuery("(max-width: 767px)", desktop)).toBe(false);
    expect(evaluateMediaQuery("(min-width: 48rem)", desktop)).toBe(true);
    expect(
      evaluateMediaQuery("(min-width: 768px) and (max-width: 1023px)", desktop)
    ).toBe(false);
    expect(
      evaluateMediaQuery("(max-width: 300px), (min-width: 1000px)", desktop)
    ).toBe(true);
    expect(
      evaluateMediaQuery("only screen and (min-width: 1108px)", desktop)
    ).toBe(true);
  });

  test("answers the colour scheme from the assumption", () => {
    expect(evaluateMediaQuery("(prefers-color-scheme: dark)", mobile)).toBe(
      false
    );
    expect(evaluateMediaQuery("(prefers-color-scheme: light)", mobile)).toBe(
      true
    );
  });

  test("refuses what it cannot assume, instead of guessing", () => {
    expect(() => evaluateMediaQuery("(hover: hover)", desktop)).toThrow();
    expect(() => evaluateMediaQuery("(min-width: 50vw)", desktop)).toThrow();
  });
});

describe("server render records every assumption", () => {
  test("media queries, storage keys and visibility", () => {
    beginServerMediaRecording(ASSUMED_VIEWPORTS.mobile);
    beginServerStorageRecording();
    beginServerVisibilityRecording();

    expect(readServerMediaQuery("(max-width: 767px)")).toBe(true);
    expect(readStorageForRender("theme")).toBeNull();
    expect(readServerVisibility()).toBe("visible");

    expect(endServerMediaRecording()).toEqual({ "(max-width: 767px)": true });
    expect(endServerStorageRecording()).toEqual(["theme"]);
    expect(endServerVisibilityRecording()).toBe(true);
  });

  test("a read outside a recorded server render is an error, not a guess", () => {
    expect(() => readServerMediaQuery("(max-width: 767px)")).toThrow();
    expect(() => readStorageForRender("theme")).toThrow();
    expect(() => readServerVisibility()).toThrow();
  });
});

describe("in the browser", () => {
  const stubBrowser = (recorded: Partial<Window> = {}) => {
    const storage = new Map([["theme", "dark"]]);
    vi.stubGlobal("window", {
      ...recorded,
      localStorage: { getItem: (key: string) => storage.get(key) ?? null },
      matchMedia: (query: string) => ({
        matches: query === "(max-width: 767px)"
      })
    });
    vi.stubGlobal("document", { visibilityState: "hidden" });
  };

  test("without server markup, reads stay live, exactly as before", () => {
    stubBrowser();

    expect(readServerMediaQuery("(max-width: 767px)")).toBe(true);
    expect(readServerMediaQuery("(min-width: 48rem)")).toBe(false);
    expect(readStorageForRender("theme")).toBe("dark");
    expect(readServerVisibility()).toBe("hidden");
  });

  test("while hydrating server markup, the recorded answers are returned", () => {
    stubBrowser({
      __HEY_SSR_ABSENT_STORAGE__: ["theme"],
      __HEY_SSR_ASSUMED_VISIBLE__: true,
      __HEY_SSR_MEDIA__: { "(min-width: 48rem)": true }
    });

    expect(readServerMediaQuery("(min-width: 48rem)")).toBe(true);
    expect(readStorageForRender("theme")).toBeNull();
    expect(readServerVisibility()).toBe("visible");
  });
});
