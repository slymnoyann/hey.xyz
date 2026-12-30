import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  reportThumbnailFallback,
  resetThumbnailReportsForTests
} from "@/helpers/thumbnailTelemetry";

const THUMBNAIL_URL =
  "https://media.orbapi.xyz/thumbnailDimension768/https://api.grove.storage/abc";
const GROVE_URL = "https://api.grove.storage/abc";

describe("thumbnail telemetry", () => {
  let track: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    track = vi.fn();
    vi.stubGlobal("umami", { track });
    resetThumbnailReportsForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetThumbnailReportsForTests();
  });

  it("reports a fallback only for proxied thumbnail urls", () => {
    reportThumbnailFallback(THUMBNAIL_URL);
    reportThumbnailFallback(GROVE_URL);
    reportThumbnailFallback(undefined);

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("media_fallback", {
      host: "media.orbapi.xyz"
    });
  });

  it("reports once per page load so a broken cdn cannot flood the stream", () => {
    reportThumbnailFallback(THUMBNAIL_URL);
    reportThumbnailFallback(THUMBNAIL_URL);
    reportThumbnailFallback(
      "https://media.orbapi.xyz/thumbnailDimension384/https://api.grove.storage/other"
    );

    expect(track).toHaveBeenCalledTimes(1);
  });

  it("stays silent when umami is unavailable", () => {
    vi.stubGlobal("umami", undefined);

    expect(() => reportThumbnailFallback(THUMBNAIL_URL)).not.toThrow();
  });
});
