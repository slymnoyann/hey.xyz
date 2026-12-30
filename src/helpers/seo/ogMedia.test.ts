import { describe, expect, it } from "vitest";
import {
  fitPlayerDimensions,
  ogContentImageDimensions,
  resolveProfileOgPresentation,
  truncateTwitterImageAlt
} from "./buildPageMeta";

describe("og media tags", () => {
  it("declares ImageKit w-1200 output, including upscaled narrow images", () => {
    expect(ogContentImageDimensions(600, 300)).toEqual({
      height: 600,
      width: 1200
    });
    expect(ogContentImageDimensions(2400, 1200)).toEqual({
      height: 600,
      width: 1200
    });
    expect(ogContentImageDimensions(undefined, 300)).toBeUndefined();
    expect(ogContentImageDimensions(0, 300)).toBeUndefined();
  });

  it("keeps a portrait frame taller than it is wide", () => {
    expect(fitPlayerDimensions(720, 1280)).toEqual({
      height: 1280,
      width: 720
    });
    expect(fitPlayerDimensions(1080, 1920)).toEqual({
      height: 1280,
      width: 720
    });
  });

  it("truncates twitter alt at 420 characters and does not invent one", () => {
    expect(truncateTwitterImageAlt("")).toBe("");
    expect(truncateTwitterImageAlt("a".repeat(421))).toHaveLength(420);
  });

  it("uses the cover for a large card and leaves a coverless profile as summary", () => {
    const covered = resolveProfileOgPresentation({
      metadata: {
        coverPicture: "https://ik.imagekit.io/lens/cover.jpg",
        picture: "https://ik.imagekit.io/lens/avatar.jpg"
      }
    });
    expect(covered.twitterCard).toBe("summary_large_image");
    expect(covered.image).toContain("tr:w-1200,h-630,q-100");

    const plain = resolveProfileOgPresentation({
      metadata: { picture: "https://ik.imagekit.io/lens/avatar.jpg" }
    });
    expect(plain.twitterCard).toBe("summary");
    expect(plain.image).not.toContain("h-630");
  });
});
