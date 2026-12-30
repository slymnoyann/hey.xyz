import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isBrowserImageCached,
  isBrowserImageDecodeFailed,
  markBrowserImageDecodeFailed,
  rememberLoadedImage
} from "@/helpers/isBrowserImageCached";

describe("isBrowserImageCached", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns false without a src", () => {
    expect(isBrowserImageCached(undefined)).toBe(false);
    expect(isBrowserImageCached("")).toBe(false);
  });

  it("returns true when the browser probe is already complete", () => {
    vi.stubGlobal(
      "Image",
      class MockImage {
        complete = true;
        naturalWidth = 520;
        #src = "";

        get src() {
          return this.#src;
        }

        set src(value: string) {
          this.#src = value;
        }
      }
    );

    expect(isBrowserImageCached("https://cdn.example/a.jpg")).toBe(true);
  });

  it("returns false when the probe has not loaded", () => {
    vi.stubGlobal(
      "Image",
      class MockImage {
        complete = false;
        naturalWidth = 0;
        #src = "";

        get src() {
          return this.#src;
        }

        set src(value: string) {
          this.#src = value;
        }
      }
    );

    expect(isBrowserImageCached("https://cdn.example/pending.jpg")).toBe(false);
  });
});

describe("rememberLoadedImage", () => {
  it("knows a picture the browser took from its srcset", () => {
    const src = "https://cdn.example/w-800/flower.jpg";
    const currentSrc = "https://cdn.example/w-640/flower.jpg";
    expect(isBrowserImageCached(src)).toBe(false);

    rememberLoadedImage(src, currentSrc);
    expect(isBrowserImageCached(src)).toBe(true);
    expect(isBrowserImageCached(currentSrc)).toBe(true);
  });

  it("does not take a broken picture for a loaded one", () => {
    const src = "https://cdn.example/broken.heic";
    markBrowserImageDecodeFailed(src);
    rememberLoadedImage(src);
    expect(isBrowserImageCached(src)).toBe(false);
  });
});

describe("isBrowserImageDecodeFailed", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is true when the probe finished with no pixels", () => {
    vi.stubGlobal(
      "Image",
      class MockImage {
        complete = true;
        naturalWidth = 0;
        set src(_value: string) {}
      }
    );

    expect(isBrowserImageDecodeFailed("https://cdn.example/a.heic")).toBe(true);
  });

  it("is false while the probe is still loading", () => {
    vi.stubGlobal(
      "Image",
      class MockImage {
        complete = false;
        naturalWidth = 0;
        set src(_value: string) {}
      }
    );

    expect(isBrowserImageDecodeFailed("https://cdn.example/a.heic")).toBe(
      false
    );
  });

  it("remembers srcs that already failed to decode", () => {
    vi.stubGlobal(
      "Image",
      class MockImage {
        complete = false;
        naturalWidth = 0;
        set src(_value: string) {}
      }
    );

    markBrowserImageDecodeFailed("https://cdn.example/remember.heic");
    expect(
      isBrowserImageDecodeFailed("https://cdn.example/remember.heic")
    ).toBe(true);
  });
});
