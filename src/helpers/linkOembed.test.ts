import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildPlatformOembedRequestUrl,
  fetchPlatformOembed,
  isPlatformOembedUrl,
  mapOembedToLinkUnfurlPayload
} from "@/helpers/linkOembed";

describe("buildPlatformOembedRequestUrl", () => {
  it("routes youtube hosts to the youtube oembed endpoint", () => {
    expect(
      buildPlatformOembedRequestUrl(
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
      )
    ).toBe(
      "https://www.youtube.com/oembed?format=json&maxwidth=480&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DdQw4w9WgXcQ"
    );
    expect(
      buildPlatformOembedRequestUrl("https://youtu.be/dQw4w9WgXcQ")
    ).toContain("https://www.youtube.com/oembed?");
    expect(
      buildPlatformOembedRequestUrl("https://m.youtube.com/watch?v=dQw4w9WgXcQ")
    ).toContain("https://www.youtube.com/oembed?");
  });

  it("leaves x and twitter posts to the server unfurl", () => {
    expect(
      buildPlatformOembedRequestUrl("https://x.com/hey/status/1")
    ).toBeNull();
    expect(
      buildPlatformOembedRequestUrl("https://www.twitter.com/hey/status/1")
    ).toBeNull();
    expect(isPlatformOembedUrl("https://x.com/hey/status/1")).toBe(false);
  });

  it("routes tiktok and spotify hosts to their oembed endpoints", () => {
    expect(
      buildPlatformOembedRequestUrl("https://www.tiktok.com/@user/video/1")
    ).toBe(
      "https://www.tiktok.com/oembed?url=https%3A%2F%2Fwww.tiktok.com%2F%40user%2Fvideo%2F1"
    );
    expect(
      buildPlatformOembedRequestUrl(
        "https://open.spotify.com/track/11dFghVXANMlKmJXsNCbNl"
      )
    ).toContain("https://open.spotify.com/oembed?");
  });

  it("returns null for non-platform urls", () => {
    expect(
      buildPlatformOembedRequestUrl("https://apnews.com/article/saudi-arabia")
    ).toBeNull();
  });
});

describe("isPlatformOembedUrl", () => {
  it("detects routed hosts and rejects everything else", () => {
    expect(isPlatformOembedUrl("https://youtu.be/dQw4w9WgXcQ")).toBe(true);
    expect(isPlatformOembedUrl("https://m.youtube.com/watch?v=1")).toBe(true);
    expect(isPlatformOembedUrl("https://x.com/hey/status/1")).toBe(false);
    expect(isPlatformOembedUrl("https://www.tiktok.com/@user/video/1")).toBe(
      true
    );
    expect(isPlatformOembedUrl("https://open.spotify.com/track/1")).toBe(true);
    expect(isPlatformOembedUrl("https://apnews.com/article/x")).toBe(false);
    expect(isPlatformOembedUrl("javascript:alert(1)")).toBe(false);
    expect(isPlatformOembedUrl("not a url")).toBe(false);
  });

  it("does not treat lookalike domains as platform hosts", () => {
    expect(isPlatformOembedUrl("https://notyoutube.com/watch?v=1")).toBe(false);
    expect(isPlatformOembedUrl("https://fakex.com/hey/status/1")).toBe(false);
  });

  it("stays in sync with the oembed route table", () => {
    const urls = [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtu.be/dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://www.twitter.com/hey/status/1",
      "https://x.com/hey/status/1",
      "https://www.tiktok.com/@user/video/1",
      "https://open.spotify.com/track/11dFghVXANMlKmJXsNCbNl",
      "https://notyoutube.com/watch?v=1",
      "https://apnews.com/article/saudi-arabia"
    ];

    for (const url of urls) {
      expect(isPlatformOembedUrl(url)).toBe(
        buildPlatformOembedRequestUrl(url) !== null
      );
    }
  });
});

describe("mapOembedToLinkUnfurlPayload", () => {
  it("maps title, thumbnail, provider, and author into the unfurl shape", () => {
    expect(
      mapOembedToLinkUnfurlPayload({
        author_name: "@hey",
        provider_name: "YouTube",
        thumbnail_url: "https://i.ytimg.com/vi/x/hqdefault.jpg",
        title: "Never Gonna Give You Up"
      })
    ).toEqual({
      description: "@hey",
      provider_name: "YouTube",
      thumbnail_url: "https://i.ytimg.com/vi/x/hqdefault.jpg",
      title: "Never Gonna Give You Up"
    });
  });

  it("drops the TikTok shell title so the card asks /unfurl", () => {
    expect(
      mapOembedToLinkUnfurlPayload({
        author_name: "TikTok",
        provider_name: "TikTok",
        title: "TikTok - Make Your Day"
      })
    ).toBeNull();
  });

  it("rejects empty oembed bodies", () => {
    expect(mapOembedToLinkUnfurlPayload({})).toBeNull();
    expect(mapOembedToLinkUnfurlPayload({ html: "<iframe>" })).toBeNull();
  });
});

describe("fetchPlatformOembed", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns null when the url has no platform oembed route", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchPlatformOembed("https://apnews.com/article/saudi-arabia")
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches and maps a youtube oembed payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        json: async () => ({
          provider_name: "YouTube",
          thumbnail_url: "https://i.ytimg.com/vi/x/hqdefault.jpg",
          title: "Never Gonna Give You Up"
        }),
        ok: true,
        status: 200
      })
    );

    await expect(
      fetchPlatformOembed("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    ).resolves.toEqual({
      provider_name: "YouTube",
      thumbnail_url: "https://i.ytimg.com/vi/x/hqdefault.jpg",
      title: "Never Gonna Give You Up"
    });
  });

  it("returns null when the oembed endpoint fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404
      })
    );

    await expect(
      fetchPlatformOembed("https://www.youtube.com/watch?v=missing")
    ).resolves.toBeNull();
  });
});
