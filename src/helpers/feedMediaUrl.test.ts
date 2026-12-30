import { describe, expect, it } from "vitest";
import {
  getFeedAttachmentImageSrc,
  getFeedAttachmentLqipSrc,
  getFeedGifDisplayUri,
  isGifAttachment,
  isGifAttachmentUri
} from "@/helpers/feedMediaUrl";

describe("feedMediaUrl", () => {
  it("detects gif and giphy uris", () => {
    expect(isGifAttachmentUri("https://cdn.example/a.gif")).toBe(true);
    expect(
      isGifAttachmentUri("https://media.giphy.com/media/abc123/giphy.gif")
    ).toBe(true);
    expect(isGifAttachmentUri("https://cdn.example/a.jpg")).toBe(false);
    expect(
      isGifAttachment({ mimeType: "image/gif", previewUri: "blob:abc" })
    ).toBe(true);
    expect(
      isGifAttachment({
        mimeType: "image/jpeg",
        uri: "https://cdn.example/a.jpg"
      })
    ).toBe(false);
  });

  it("keeps gif uris unmodified for feed display", () => {
    const uri = "https://media.giphy.com/media/abc123/giphy.gif";
    expect(getFeedGifDisplayUri(uri)).toBe(uri);
    expect(getFeedAttachmentImageSrc(uri, "tr:w-1000,f-webp")).toBe(uri);
    expect(getFeedAttachmentLqipSrc(uri)).toBeUndefined();
  });

  it("never lets ImageKit upscale a Lens GIF snapshot", () => {
    const file = "2550e921f8_A591VG4Kg.gif";
    const shrinkOnly = `https://ik.imagekit.io/lens/tr:w-1000,c-at_max,q-60/${file}`;

    expect(
      getFeedGifDisplayUri(`https://ik.imagekit.io/lens/tr:w-1000/${file}`)
    ).toBe(shrinkOnly);
    expect(getFeedGifDisplayUri(shrinkOnly)).toBe(shrinkOnly);
    expect(
      getFeedAttachmentImageSrc(
        `https://ik.imagekit.io/lens/tr:w-1000/${file}`,
        "tr:w-780,f-auto"
      )
    ).toBe(shrinkOnly);
    expect(getFeedGifDisplayUri(`https://ik.imagekit.io/lens/${file}`)).toBe(
      `https://ik.imagekit.io/lens/${file}`
    );
  });
});
