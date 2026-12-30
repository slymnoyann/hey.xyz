import { describe, expect, it } from "vitest";
import {
  getFeedAttachmentImageFrameHeightPx,
  getFeedMediaFrameStyle,
  getFeedVideoFrameHeightPx,
  resolveFeedMediaFrame
} from "@/helpers/resolveFeedMediaFrame";

describe("resolveFeedMediaFrame", () => {
  it("fills the mosaic frame when dimensions are missing", () => {
    const frame = resolveFeedMediaFrame({
      imageCount: 2,
      isFeedSingleImage: false,
      tier: "desktop"
    });

    expect(frame.aspectWidth).toBe(2);
    expect(frame.aspectHeight).toBe(1);
    expect(frame.frameWidthPx).toBe(577);
    expect(frame.frameHeightPx).toBe(289);
  });

  it("reserves a 16:9 slot when a single image has no dimensions", () => {
    const frame = resolveFeedMediaFrame({
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "mobile"
    });

    expect(frame.aspectWidth).toBe(16);
    expect(frame.aspectHeight).toBe(9);
    expect(frame.frameHeightPx).toBeGreaterThan(0);
    expect(frame.frameHeightPx).toBeLessThanOrEqual(400);
    expect(frame.frameWidthPx).toBe(frame.maxWidthPx);
  });

  it("reserves a full-width 16:9 slot on desktop when dimensions are missing", () => {
    const frame = resolveFeedMediaFrame({
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "desktop"
    });

    expect(frame.aspectWidth).toBe(16);
    expect(frame.aspectHeight).toBe(9);
    expect(frame.frameWidthPx).toBe(frame.maxWidthPx);
    expect(frame.frameHeightPx).toBe(325);
  });

  it("clamps metadata aspect ratio into supported bounds", () => {
    const frame = resolveFeedMediaFrame({
      height: 4000,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "desktop",
      width: 1000
    });

    expect(frame.aspectRatio).toBe(0.5);
    expect(frame.frameHeightPx).toBe(400);
    expect(frame.frameWidthPx).toBe(200);
  });

  it("preserves portrait metadata instead of forcing a square frame", () => {
    const frame = resolveFeedMediaFrame({
      height: 1350,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "desktop",
      width: 1080
    });

    expect(frame.aspectRatio).toBeCloseTo(1080 / 1350, 5);
    expect(frame.frameHeightPx).toBe(400);
    expect(frame.frameWidthPx).toBeLessThan(frame.maxWidthPx);
  });

  it("raises desktop single-image max height and shrinks width when capped", () => {
    const frame = resolveFeedMediaFrame({
      height: 1000,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "desktop",
      width: 1000
    });

    expect(frame.frameHeightPx).toBe(400);
    expect(frame.frameWidthPx).toBe(400);
    expect(frame.frameWidthPx).toBeLessThan(frame.maxWidthPx);
  });

  it("keeps full width for landscape images under the height cap", () => {
    const frame = resolveFeedMediaFrame({
      height: 900,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "desktop",
      width: 1600
    });

    expect(frame.frameWidthPx).toBe(577);
    expect(frame.frameHeightPx).toBeLessThanOrEqual(400);
  });

  it("hugs ultra-wide single images instead of letterboxing to 2:1", () => {
    const frame = resolveFeedMediaFrame({
      height: 1000,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "desktop",
      width: 4000
    });

    expect(frame.aspectRatio).toBe(4);
    expect(frame.frameWidthPx).toBe(577);
    expect(frame.frameHeightPx).toBe(144);
  });

  it("shows quoted single images at feed height without cropping to a wide box", () => {
    const frame = resolveFeedMediaFrame({
      density: "quoted",
      height: 1350,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "desktop",
      width: 1080
    });

    expect(frame.frameHeightPx).toBe(400);
    expect(frame.frameWidthPx).toBeLessThan(frame.maxWidthPx);
    expect(frame.maxWidthPx).toBe(545);
  });

  it("uses a shorter cap when quote media sits under parent media", () => {
    const frame = resolveFeedMediaFrame({
      density: "quotedNested",
      imageCount: 1,
      isFeedSingleImage: true,
      mediaType: "video",
      tier: "desktop"
    });

    expect(frame.frameHeightPx).toBeLessThanOrEqual(280);
    expect(frame.frameWidthPx).toBe(frame.maxWidthPx);
  });

  it("fills the mosaic slot for multi-image grids", () => {
    expect(getFeedAttachmentImageFrameHeightPx("desktop", 2)).toBe(289);
    expect(getFeedAttachmentImageFrameHeightPx("desktop", 5)).toBe(385);

    const portraitFirst = resolveFeedMediaFrame({
      height: 1350,
      imageCount: 5,
      isFeedSingleImage: false,
      tier: "desktop",
      width: 1080
    });

    expect(portraitFirst.frameWidthPx).toBe(577);
    expect(portraitFirst.frameHeightPx).toBe(385);
  });

  it("matches video fallback height on desktop", () => {
    const frame = resolveFeedMediaFrame({
      mediaType: "video",
      tier: "desktop"
    });

    expect(getFeedVideoFrameHeightPx("desktop")).toBe(frame.frameHeightPx);
  });

  it("fills the attachment column for landscape videos", () => {
    const fallback = resolveFeedMediaFrame({
      mediaType: "video",
      tier: "desktop"
    });

    expect(fallback.frameWidthPx).toBe(fallback.maxWidthPx);
    expect(fallback.frameWidthPx).toBe(577);
    expect(fallback.frameHeightPx).toBeLessThanOrEqual(325);

    const wide = resolveFeedMediaFrame({
      height: 1080,
      mediaType: "video",
      tier: "desktop",
      width: 1920
    });

    expect(wide.frameWidthPx).toBe(wide.maxWidthPx);
  });

  it("shrinks portrait videos instead of cropping to full width", () => {
    const frame = resolveFeedMediaFrame({
      height: 1920,
      mediaType: "video",
      tier: "desktop",
      width: 1080
    });

    expect(frame.frameWidthPx).toBeLessThan(frame.maxWidthPx);
    expect(frame.frameHeightPx).toBe(325);
  });

  it("hugs square 1:1 videos instead of stretching them into 16:9 pillarboxes", () => {
    const frame = resolveFeedMediaFrame({
      height: 1080,
      mediaType: "video",
      tier: "desktop",
      width: 1080
    });

    expect(frame.fillsColumn).toBe(false);
    expect(frame.frameWidthPx).toBe(325);
    expect(frame.frameHeightPx).toBe(325);
  });

  it("hugs ultra-wide image strips without tall vertical letterbox bands", () => {
    const eightToOne = resolveFeedMediaFrame({
      height: 120,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "desktop",
      width: 960
    });

    expect(eightToOne.aspectRatio).toBe(8);
    expect(eightToOne.frameWidthPx).toBe(577);
    expect(eightToOne.frameHeightPx).toBe(72);

    const tickerStrip = resolveFeedMediaFrame({
      height: 55,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "desktop",
      width: 1200
    });

    expect(tickerStrip.aspectRatio).toBe(12);
    expect(tickerStrip.frameWidthPx).toBe(577);
    expect(tickerStrip.frameHeightPx).toBe(48);
  });

  it("pins pixel width so a wider composer cannot stretch the feed frame", () => {
    const frame = resolveFeedMediaFrame({
      height: 1000,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "desktop",
      width: 1600
    });

    expect(frame.frameWidthPx).toBe(frame.maxWidthPx);

    const style = getFeedMediaFrameStyle(frame, "desktop");

    expect(style.width).toBe(`${frame.frameWidthPx}px`);
    expect(style.aspectRatio).toBe(
      `${frame.frameWidthPx} / ${frame.frameHeightPx}`
    );
  });

  it("fills the live mobile column instead of pinning the 390px assumption", () => {
    const landscape = resolveFeedMediaFrame({
      height: 900,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "mobile",
      width: 1600
    });

    expect(landscape.fillsColumn).toBe(false);
    expect(landscape.frameWidthPx).toBe(295);

    const landscapeStyle = getFeedMediaFrameStyle(landscape, "mobile");

    expect(landscapeStyle.width).toBe("min(100%, 711px)");

    const square = resolveFeedMediaFrame({
      height: 1000,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "mobile",
      width: 1000
    });
    const squareStyle = getFeedMediaFrameStyle(square, "mobile");

    expect(squareStyle.width).toBe("min(100%, 400px)");

    const mosaic = resolveFeedMediaFrame({
      imageCount: 2,
      isFeedSingleImage: false,
      tier: "tablet"
    });
    const mosaicStyle = getFeedMediaFrameStyle(mosaic, "tablet");

    expect(mosaic.fillsColumn).toBe(true);
    expect(mosaicStyle.width).toBe("100%");
    expect(mosaicStyle.minWidth).toBe("100%");
    expect(mosaicStyle.maxHeight).toBe("400px");
  });

  it("sizes virtua estimates from the live mobile viewport", () => {
    const phone = resolveFeedMediaFrame({
      height: 900,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "mobile",
      viewportWidthPx: 390,
      width: 1600
    });
    const widePane = resolveFeedMediaFrame({
      height: 900,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "mobile",
      viewportWidthPx: 687,
      width: 1600
    });

    const ipadMini = resolveFeedMediaFrame({
      height: 900,
      imageCount: 1,
      isFeedSingleImage: true,
      tier: "tablet",
      viewportWidthPx: 744,
      width: 1600
    });

    expect(phone.frameWidthPx).toBe(295);
    expect(widePane.frameWidthPx).toBe(687 - 40 - 55);
    expect(ipadMini.frameWidthPx).toBe(744 - 40 - 52 - 32 - 40 - 55);
    expect(widePane.frameHeightPx).toBeGreaterThan(phone.frameHeightPx);
  });
});
