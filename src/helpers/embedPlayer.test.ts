import { describe, expect, it } from "vitest";
import { parseEmbedPlayerFromUrl } from "@/helpers/embedPlayer";

describe("parseEmbedPlayerFromUrl", () => {
  it("embeds youtube videos, shorts, and a start time", () => {
    expect(
      parseEmbedPlayerFromUrl("https://youtu.be/abcdefghijk?t=90")?.playerUri
    ).toBe("https://www.youtube-nocookie.com/embed/abcdefghijk?start=90");
    expect(
      parseEmbedPlayerFromUrl("https://m.youtube.com/shorts/shortid")?.ratio
    ).toBe("tall");
    expect(
      parseEmbedPlayerFromUrl("https://music.youtube.com/watch?v=musicid")
        ?.playerUri
    ).toBe("https://www.youtube-nocookie.com/embed/musicid");
    expect(
      parseEmbedPlayerFromUrl("https://youtu.be/abcdefghijk")?.posterUri
    ).toBe("https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg");
  });

  it("embeds twitch video, clip, and channel", () => {
    expect(
      parseEmbedPlayerFromUrl("https://www.twitch.tv/videos/123", "hey.xyz")
        ?.playerUri
    ).toContain("video=123");
    expect(
      parseEmbedPlayerFromUrl(
        "https://www.twitch.tv/user/clip/ClipId",
        "hey.xyz"
      )?.playerUri
    ).toContain("clip=ClipId");
    expect(
      parseEmbedPlayerFromUrl("https://twitch.tv/channelname", "hey.xyz")
        ?.playerUri
    ).toContain("channel=channelname");
  });

  it("embeds spotify, soundcloud, apple music, and vimeo", () => {
    expect(
      parseEmbedPlayerFromUrl("https://open.spotify.com/track/trackid")
        ?.playerUri
    ).toBe("https://open.spotify.com/embed/track/trackid");
    expect(
      parseEmbedPlayerFromUrl("https://soundcloud.com/artist/sets/mix")?.height
    ).toBe(380);
    expect(
      parseEmbedPlayerFromUrl("https://music.apple.com/us/song/name/123?i=456")
        ?.playerUri
    ).toContain("embed.music.apple.com");
    expect(parseEmbedPlayerFromUrl("https://vimeo.com/12345")?.playerUri).toBe(
      "https://player.vimeo.com/video/12345"
    );
  });

  it("embeds giphy, flickr albums, bandcamp, and freemix tracks", () => {
    expect(
      parseEmbedPlayerFromUrl("https://giphy.com/gifs/cat-abc123")?.kind
    ).toBe("gif");
    expect(
      parseEmbedPlayerFromUrl(
        "https://www.flickr.com/photos/name/albums/721777"
      )?.playerUri
    ).toBe("https://embedr.flickr.com/photosets/721777");
    expect(
      parseEmbedPlayerFromUrl("https://artist.bandcamp.com/track/song")?.ratio
    ).toBe("square");
    expect(
      parseEmbedPlayerFromUrl(
        "https://app.freemix.fm/track/did:plc:abc/2222222222222"
      )?.height
    ).toBe(175);
    expect(
      parseEmbedPlayerFromUrl(
        "https://app.freemix.fm/track/did:plc:abc/2222222222222/tree"
      )
    ).toBeNull();
  });

  it("leaves an ordinary link as a card", () => {
    expect(parseEmbedPlayerFromUrl("https://hey.xyz/about")).toBeNull();
  });
});
