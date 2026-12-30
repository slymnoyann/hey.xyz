import { describe, expect, it } from "vitest";
import { DEFAULT_AVATAR, PLACEHOLDER_IMAGE } from "@/data/constants";
import {
  isHeicImageBuffer,
  shouldAttemptHeicConversion
} from "@/helpers/isHeicImage";

const heicHeader = Uint8Array.from([
  0x00, 0x00, 0x00, 0x24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63
]);

const jpegHeader = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

describe("isHeicImageBuffer", () => {
  it("detects ftyp heic brands", () => {
    expect(isHeicImageBuffer(heicHeader)).toBe(true);
    expect(
      isHeicImageBuffer(
        Uint8Array.from([
          0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x69, 0x66, 0x31
        ])
      )
    ).toBe(true);
  });

  it("rejects jpeg and short buffers", () => {
    expect(isHeicImageBuffer(jpegHeader)).toBe(false);
    expect(isHeicImageBuffer(new Uint8Array([0x00, 0x00]))).toBe(false);
    expect(isHeicImageBuffer(undefined)).toBe(false);
  });
});

describe("shouldAttemptHeicConversion", () => {
  it("attempts grove hashes and skips obvious rasters", () => {
    expect(
      shouldAttemptHeicConversion(
        "https://api.grove.storage/1a532242fe240ea21ef5a6b686671bfcc1a1d872931363cec8afe5784120987a"
      )
    ).toBe(true);
    expect(shouldAttemptHeicConversion("https://cdn.example/photo.jpg")).toBe(
      false
    );
    expect(shouldAttemptHeicConversion(PLACEHOLDER_IMAGE)).toBe(false);
    expect(shouldAttemptHeicConversion(DEFAULT_AVATAR)).toBe(false);
    expect(shouldAttemptHeicConversion("blob:https://hey.xyz/1")).toBe(false);
  });

  it("skips the thumbnail cdn because it only answers with webp", () => {
    expect(
      shouldAttemptHeicConversion(
        "https://media.orbapi.xyz/thumbnailDimension768/https://api.grove.storage/abc"
      )
    ).toBe(false);
  });

  it("still attempts ipfs and arweave sources", () => {
    expect(
      shouldAttemptHeicConversion("https://gw.ipfs-lens.dev/ipfs/QmAvatar")
    ).toBe(true);
    expect(shouldAttemptHeicConversion("https://gateway.arweave.net/abc")).toBe(
      true
    );
  });
});
