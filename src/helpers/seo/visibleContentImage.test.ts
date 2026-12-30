import { describe, expect, it } from "vitest";
import { TRANSFORMS } from "@/data/constants";
import {
  buildImageCreditText,
  buildImageLicenseUrl,
  buildVisibleContentImageUrl
} from "./visibleContentImage";

describe("buildImageCreditText", () => {
  it("matches JSON-LD creditText for named accounts", () => {
    expect(buildImageCreditText("Hey", "hey")).toBe("Hey (@hey)");
  });

  it("falls back without a username", () => {
    expect(buildImageCreditText("Hey")).toBe("Hey");
  });
});

describe("buildImageLicenseUrl", () => {
  it("points at the copyright page", () => {
    expect(buildImageLicenseUrl()).toMatch(/\/copyright$/);
  });
});

describe("buildVisibleContentImageUrl", () => {
  it("keeps non-Lens URLs intact", () => {
    expect(buildVisibleContentImageUrl("https://example.com/photo.jpg")).toBe(
      "https://example.com/photo.jpg"
    );
  });

  it("keeps GIF originals", () => {
    expect(
      buildVisibleContentImageUrl("https://media.giphy.com/media/abc.gif")
    ).toBe("https://media.giphy.com/media/abc.gif");
  });

  it("applies the feed attachment transform on Lens snapshots", () => {
    const url = buildVisibleContentImageUrl(
      "https://ik.imagekit.io/lens/abc/photo.jpg"
    );
    expect(url).toContain(TRANSFORMS.ATTACHMENT_FEED);
  });
});
