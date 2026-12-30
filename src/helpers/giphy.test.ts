import { describe, expect, it } from "vitest";
import { isGifWidescreen } from "@/helpers/giphy";
import type { IGif } from "@/types/giphy";

const gifWithSize = (width: number, height: number): IGif => ({
  id: "gif",
  images: {
    original: {
      height,
      url: "https://media.giphy.com/media/abc/giphy.gif",
      width
    }
  },
  slug: "gif",
  title: "gif"
});

describe("isGifWidescreen", () => {
  it("accepts exact 16:9", () => {
    expect(isGifWidescreen(gifWithSize(1920, 1080))).toBe(true);
    expect(isGifWidescreen(gifWithSize(1280, 720))).toBe(true);
  });

  it("rejects square and portrait", () => {
    expect(isGifWidescreen(gifWithSize(500, 500))).toBe(false);
    expect(isGifWidescreen(gifWithSize(1080, 1920))).toBe(false);
    expect(isGifWidescreen(gifWithSize(800, 600))).toBe(false);
  });

  it("rejects 16:10 outside the 16:9 tolerance", () => {
    expect(isGifWidescreen(gifWithSize(1920, 1200))).toBe(false);
  });
});
