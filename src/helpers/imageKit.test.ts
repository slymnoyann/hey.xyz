import { describe, expect, it, vi } from "vitest";

const GROVE_HASH =
  "0a3bdf2a6cb2d14d345918e764f7651b2968b926e115a6793fae4e32f96db2ef";
const GROVE_URL = `https://api.grove.storage/${GROVE_HASH}`;
const SNAPSHOT_URL = `https://ik.imagekit.io/lens/${GROVE_HASH}`;

const loadImageKit = async (enabled: boolean) => {
  vi.resetModules();
  vi.stubEnv("VITE_GROVE_MEDIA_THUMBNAILS", enabled ? "true" : "false");
  const module = await import("@/helpers/imageKit");

  return module.default;
};

describe("imageKit grove thumbnails", () => {
  it("routes a grove blob through the thumbnail cdn at the requested bucket", async () => {
    const imageKit = await loadImageKit(true);

    expect(imageKit(GROVE_URL, "tr:w-1000,f-webp,q-100")).toBe(
      `https://media.orbapi.xyz/thumbnailDimension768/${GROVE_URL}`
    );
  });

  it("keeps the grove url raw so the cdn does not answer with 302", async () => {
    const imageKit = await loadImageKit(true);
    const result = imageKit(GROVE_URL, "tr:w-780,f-webp,q-100");

    expect(result).toContain(GROVE_URL);
    expect(result).not.toContain("https%3A%2F%2F");
  });

  it("rounds up to the smallest bucket that covers the width", async () => {
    const imageKit = await loadImageKit(true);
    const bucketOf = (transform: string): string =>
      imageKit(GROVE_URL, transform).split("/thumbnailDimension")[1] ?? "";

    expect(bucketOf("tr:w-40")).toMatch(/^128\//);
    expect(bucketOf("tr:w-100")).toMatch(/^128\//);
    expect(bucketOf("tr:w-128")).toMatch(/^128\//);
    expect(bucketOf("tr:w-129")).toMatch(/^384\//);
    expect(bucketOf("tr:w-350")).toMatch(/^384\//);
    expect(bucketOf("tr:w-400")).toMatch(/^512\//);
    expect(bucketOf("tr:w-512")).toMatch(/^512\//);
    expect(bucketOf("tr:w-600")).toMatch(/^768\//);
    expect(bucketOf("tr:w-780")).toMatch(/^768\//);
  });

  it("clamps at 768 because 1024 can return the untouched original", async () => {
    const imageKit = await loadImageKit(true);

    for (const transform of ["tr:w-1000", "tr:w-1350", "tr:w-2000"]) {
      expect(imageKit(GROVE_URL, transform)).toBe(
        `https://media.orbapi.xyz/thumbnailDimension768/${GROVE_URL}`
      );
    }
  });

  it("defaults to 768 when the transform has no width", async () => {
    const imageKit = await loadImageKit(true);

    expect(imageKit(GROVE_URL, "tr:f-webp")).toBe(
      `https://media.orbapi.xyz/thumbnailDimension768/${GROVE_URL}`
    );
  });

  it("leaves urls the cdn cannot resolve untouched", async () => {
    const imageKit = await loadImageKit(true);

    expect(imageKit(`${GROVE_URL}?foo=bar`, "tr:w-768")).toBe(
      `${GROVE_URL}?foo=bar`
    );
    expect(imageKit(`${GROVE_URL}.png`, "tr:w-768")).toBe(`${GROVE_URL}.png`);
    expect(
      imageKit(`https://api.grove.storage/${GROVE_HASH}/extra`, "tr:w-768")
    ).toBe(`https://api.grove.storage/${GROVE_HASH}/extra`);
    expect(
      imageKit(
        `https://api.grove.storage/${GROVE_HASH.slice(0, 32)}`,
        "tr:w-768"
      )
    ).toBe(`https://api.grove.storage/${GROVE_HASH.slice(0, 32)}`);
    expect(imageKit("https://example.com/a.png", "tr:w-768")).toBe(
      "https://example.com/a.png"
    );
  });

  it("returns grove blobs raw when the flag is off", async () => {
    const imageKit = await loadImageKit(false);

    expect(imageKit(GROVE_URL, "tr:w-1000,f-webp,q-100")).toBe(GROVE_URL);
  });

  it("keeps the existing imagekit snapshot behaviour", async () => {
    const imageKit = await loadImageKit(true);

    expect(imageKit(SNAPSHOT_URL, "tr:w-350,h-350,f-webp,q-100")).toBe(
      `https://ik.imagekit.io/lens/tr:w-350,h-350,f-webp,q-100/${GROVE_HASH}`
    );
  });

  it("skips a snapshot that is already wide enough", async () => {
    const imageKit = await loadImageKit(true);
    const wide = `https://ik.imagekit.io/lens/tr:w-1000/${GROVE_HASH}`;

    expect(imageKit(wide, "tr:w-350")).toBe(wide);
  });

  it("returns empty for an empty url", async () => {
    const imageKit = await loadImageKit(true);

    expect(imageKit("", "tr:w-768")).toBe("");
  });

  it("shrinks avatar-sized ipfs images and keeps larger ones original", async () => {
    const imageKit = await loadImageKit(true);
    const { IPFS_GATEWAY } = await import("@/data/constants");
    const url = `${IPFS_GATEWAY}/${"Q".repeat(46)}`;

    expect(imageKit(url, "tr:w-100,h-100")).toBe(
      `https://media.orbapi.xyz/thumbnailDimension128/${url}`
    );
    expect(imageKit(url, "tr:w-1000")).toBe(url);
    expect(imageKit(`${url}/image.png`, "tr:w-100")).toBe(`${url}/image.png`);
  });
});
