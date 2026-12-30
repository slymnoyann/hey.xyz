import { describe, expect, it } from "vitest";
import {
  markShimmerImagePainted,
  srcSetUrls,
  wasShimmerImagePainted
} from "./shimmerPaintedImages";

describe("shimmerPaintedImages", () => {
  it("splits srcset candidates without breaking ImageKit commas", () => {
    expect(
      srcSetUrls(
        "https://ik.imagekit.io/lens/tr:w-780,f-auto,q-85/a.jpg 780w, https://ik.imagekit.io/lens/tr:w-1000,f-auto,q-85/a.jpg 1000w"
      )
    ).toEqual([
      "https://ik.imagekit.io/lens/tr:w-780,f-auto,q-85/a.jpg",
      "https://ik.imagekit.io/lens/tr:w-1000,f-auto,q-85/a.jpg"
    ]);
    expect(srcSetUrls(undefined)).toEqual([]);
  });

  it("matches a tile by src or by any srcset candidate", () => {
    markShimmerImagePainted(["https://cdn.example/thumb768/a", null]);

    expect(wasShimmerImagePainted("https://cdn.example/thumb768/a")).toBe(true);
    expect(
      wasShimmerImagePainted(
        "https://cdn.example/other",
        "https://cdn.example/thumb768/a 780w"
      )
    ).toBe(true);
    expect(wasShimmerImagePainted("https://cdn.example/b")).toBe(false);
  });
});
