import { describe, expect, it } from "vitest";
import { getGifVideoSources } from "@/helpers/gifVideo";

describe("gifVideo", () => {
  it("maps a giphy media URL to its MP4 rendition", () => {
    expect(
      getGifVideoSources("https://media.giphy.com/media/abc123/giphy.gif")
    ).toEqual({
      mp4: "https://i.giphy.com/media/abc123/giphy.mp4",
      poster: "https://i.giphy.com/media/abc123/giphy_s.gif"
    });
  });

  it("accepts the i.giphy.com form", () => {
    expect(
      getGifVideoSources("https://i.giphy.com/media/xyz789/giphy.gif")
    ).toEqual({
      mp4: "https://i.giphy.com/media/xyz789/giphy.mp4",
      poster: "https://i.giphy.com/media/xyz789/giphy_s.gif"
    });
  });

  it("keeps the original query string out of the MP4 URL", () => {
    expect(
      getGifVideoSources("https://media.giphy.com/media/abc123/giphy.gif?cid=1")
    ).toEqual({
      mp4: "https://i.giphy.com/media/abc123/giphy.mp4",
      poster: "https://i.giphy.com/media/abc123/giphy_s.gif"
    });
  });

  it("returns null for GIFs with no rendition", () => {
    expect(
      getGifVideoSources("https://ik.imagekit.io/lens/tr:w-1000/clip.gif")
    ).toBeNull();
    expect(getGifVideoSources("https://cdn.example/a.gif")).toBeNull();
  });

  it("returns null for non-gif and empty inputs", () => {
    expect(getGifVideoSources("https://cdn.example/a.jpg")).toBeNull();
    expect(getGifVideoSources(undefined)).toBeNull();
    expect(getGifVideoSources("")).toBeNull();
  });
});
