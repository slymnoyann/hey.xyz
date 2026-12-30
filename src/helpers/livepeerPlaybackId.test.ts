import { describe, expect, it } from "vitest";
import {
  getLivepeerPlaybackId,
  getLivepeerPlaybackIdFromUrl
} from "@/helpers/livepeerPlaybackId";

describe("getLivepeerPlaybackIdFromUrl", () => {
  it("parses HLS playback IDs", () => {
    expect(
      getLivepeerPlaybackIdFromUrl(
        "https://lp-playback.com/hls/f5eese9wwl88k4g8/index.m3u8"
      )
    ).toBe("f5eese9wwl88k4g8");
  });

  it("returns undefined for Grove MP4s", () => {
    expect(
      getLivepeerPlaybackIdFromUrl("https://api.grove.storage/abc123.mp4")
    ).toBeUndefined();
  });
});

describe("getLivepeerPlaybackId", () => {
  it("reads the first Livepeer source in a list", () => {
    expect(
      getLivepeerPlaybackId([
        {
          height: null,
          mime: "application/vnd.apple.mpegurl",
          src: "https://lp-playback.com/hls/f5eese9wwl88k4g8/index.m3u8",
          type: "hls",
          width: null
        }
      ])
    ).toBe("f5eese9wwl88k4g8");
  });
});
