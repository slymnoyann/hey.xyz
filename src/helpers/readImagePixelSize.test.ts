import { afterEach, describe, expect, it, vi } from "vitest";
import { readImagePixelSize } from "@/helpers/readImagePixelSize";

const stubProbe = (size: { height: number; width: number }) => {
  vi.stubGlobal(
    "Image",
    class {
      naturalHeight = 0;
      naturalWidth = 0;

      set src(_: string) {
        this.naturalHeight = size.height;
        this.naturalWidth = size.width;
      }
    }
  );
};

const image = (props: Partial<HTMLImageElement>) =>
  ({
    currentSrc: "https://cdn.example/a.webp",
    naturalHeight: 103,
    naturalWidth: 192,
    srcset: "",
    ...props
  }) as HTMLImageElement;

describe("readImagePixelSize", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads the file's own pixels when srcset scaled the reported size", () => {
    stubProbe({ height: 413, width: 768 });

    expect(
      readImagePixelSize(image({ srcset: "https://cdn.example/a.webp 780w" }))
    ).toEqual({ height: 413, width: 768 });
  });

  it("keeps the reported size without srcset", () => {
    stubProbe({ height: 1, width: 1 });

    expect(readImagePixelSize(image({}))).toEqual({ height: 103, width: 192 });
  });

  it("falls back to the reported size when the file left the memory cache", () => {
    stubProbe({ height: 0, width: 0 });

    expect(
      readImagePixelSize(image({ srcset: "https://cdn.example/a.webp 780w" }))
    ).toEqual({ height: 103, width: 192 });
  });
});
