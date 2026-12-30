import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const heicTo = vi.hoisted(() =>
  vi.fn(async (args: { type: string }) => {
    if (args.type === "bitmap") {
      throw new Error("bitmap unavailable in tests");
    }

    return new Blob([new Uint8Array([0xff, 0xd8, 0xff])], {
      type: "image/jpeg"
    });
  })
);

vi.mock("heic-to/csp", () => ({
  heicTo
}));

import {
  peekConvertedImageSrc,
  resetConvertedImageSrcCache,
  resolveBrowserDisplayableImageSrc
} from "@/helpers/convertHeicImage";

const HEIC_SRC =
  "https://api.grove.storage/1a532242fe240ea21ef5a6b686671bfcc1a1d872931363cec8afe5784120987a";

const heicBytes = Uint8Array.from([
  0x00, 0x00, 0x00, 0x24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63, 0x00,
  0x00, 0x00, 0x00
]);

const jpegBytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

describe("resolveBrowserDisplayableImageSrc", () => {
  beforeEach(() => {
    resetConvertedImageSrcCache();
    heicTo.mockClear();
    vi.stubGlobal(
      "Image",
      class MockImage {
        naturalWidth = 0;
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        set src(_value: string) {
          queueMicrotask(() => this.onerror?.());
        }
      }
    );
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => "blob:converted-heic"),
      revokeObjectURL: vi.fn()
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetConvertedImageSrcCache();
  });

  it("returns null for non-heic responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(new Blob([jpegBytes])))
    );

    await expect(
      resolveBrowserDisplayableImageSrc(HEIC_SRC)
    ).resolves.toBeNull();
    expect(heicTo).not.toHaveBeenCalled();
  });

  it("converts heic bytes to a blob url", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(new Blob([heicBytes])))
    );

    await expect(resolveBrowserDisplayableImageSrc(HEIC_SRC)).resolves.toBe(
      "blob:converted-heic"
    );
    expect(peekConvertedImageSrc(HEIC_SRC)).toBe("blob:converted-heic");
    expect(heicTo).toHaveBeenCalled();
  });

  it("skips fetch for jpeg urls", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      resolveBrowserDisplayableImageSrc("https://cdn.example/a.jpg")
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
