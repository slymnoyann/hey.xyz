import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";

export type EmbedPlayerKind = "gif" | "iframe";

export interface EmbedPlayerSource {
  src: string;
  type: string;
}

export interface EmbedPlayer {
  /** Fixed pixel height. Absent when the frame uses a 16:9 or 9:16 ratio. */
  height?: number;
  kind: EmbedPlayerKind;
  label: string;
  /** Opens when the embedded document cannot start. */
  openUri?: string;
  playerUri: string;
  posterUri?: string;
  ratio: "square" | "tall" | "video";
  sources?: EmbedPlayerSource[];
}

const GIPHY_MEDIA_HOST = /media(?:[0-4]\.giphy\.com|\.giphy\.com)/i;
const GIF_FILENAME = /^(\S+)\.(webp|gif|mp4)$/i;
const FREEMIX_RKEY = /^[2-7a-z]{13}$/;
const FREEMIX_HOSTS = new Set(["app.freemix.fm", "staging.freemix.fm"]);
const BANDCAMP_HOST = /^[a-z\d][a-z\d-]{2,}[a-z\d]\.bandcamp\.com$/i;
const FLICKR_BASE58 =
  "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";

const parseYouTubeStart = (value: string | null): number => {
  const match = value?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);

  if (!match) {
    return 0;
  }

  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);

  return hours * 3600 + minutes * 60 + seconds;
};

const youtubePlayer = (
  videoId: string,
  start: number,
  tall: boolean
): EmbedPlayer => {
  const id = encodeURIComponent(videoId);
  const startQuery = start > 0 ? `${tall ? "?" : "&"}t=${start}s` : "";

  return {
    kind: "iframe",
    label: tall ? "YouTube Shorts" : "YouTube",
    openUri: tall
      ? `https://www.youtube.com/shorts/${id}${startQuery}`
      : `https://www.youtube.com/watch?v=${id}${start > 0 ? `&t=${start}s` : ""}`,
    playerUri: `https://www.youtube-nocookie.com/embed/${id}${start > 0 ? `?start=${start}` : ""}`,
    posterUri: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    ratio: tall ? "tall" : "video"
  };
};

const parseTenorGif = (
  url: URL
): {
  dimensions: { height: number; width: number };
  playerUri: string;
  sources: EmbedPlayerSource[];
} | null => {
  if (url.hostname !== "media.tenor.com") {
    return null;
  }

  const [, id, filename] = url.pathname.split("/");

  if (!id || !filename || !id.includes("AAAAC")) {
    return null;
  }

  const height = Number(url.searchParams.get("hh"));
  const width = Number(url.searchParams.get("ww"));

  if (
    !Number.isFinite(height) ||
    !Number.isFinite(width) ||
    height <= 0 ||
    width <= 0
  ) {
    return null;
  }

  const webmUrl = `https://t.gifs.bsky.app/${id.replace("AAAAC", "AAAP3")}/${filename.replace(".gif", ".webm")}`;
  const mp4Url = `https://t.gifs.bsky.app/${id.replace("AAAAC", "AAAP1")}/${filename.replace(".gif", ".mp4")}`;

  return {
    dimensions: { height, width },
    playerUri: mp4Url,
    sources: [
      { src: webmUrl, type: "video/webm" },
      { src: mp4Url, type: "video/mp4" }
    ]
  };
};

const parseKlipyGif = (
  url: URL
): {
  dimensions: { height: number; width: number };
  playerUri: string;
  sources: EmbedPlayerSource[];
} | null => {
  if (url.hostname !== "static.klipy.com" || !url.pathname.startsWith("/ii/")) {
    return null;
  }

  const height = Number(url.searchParams.get("hh"));
  const width = Number(url.searchParams.get("ww"));
  const webmSlug = url.searchParams.get("webm");
  const mp4Slug = url.searchParams.get("mp4");

  if (
    !Number.isFinite(height) ||
    !Number.isFinite(width) ||
    height <= 0 ||
    width <= 0 ||
    (!webmSlug && !mp4Slug)
  ) {
    return null;
  }

  const buildVideoUrl = (slug: string, extension: string): string => {
    const next = new URL(url.href);
    next.hostname = "k.gifs.bsky.app";
    next.search = "";
    const parts = next.pathname.split("/");
    parts[parts.length - 1] = `${slug}.${extension}`;
    next.pathname = parts.join("/");
    return next.href;
  };

  const sources: EmbedPlayerSource[] = [];

  if (webmSlug) {
    sources.push({ src: buildVideoUrl(webmSlug, "webm"), type: "video/webm" });
  }

  if (mp4Slug) {
    sources.push({ src: buildVideoUrl(mp4Slug, "mp4"), type: "video/mp4" });
  }

  return {
    dimensions: { height, width },
    playerUri: mp4Slug
      ? buildVideoUrl(mp4Slug, "mp4")
      : buildVideoUrl(webmSlug ?? "", "webm"),
    sources
  };
};

const gifFrame = (
  label: string,
  playerUri: string,
  dimensions?: { height: number; width: number },
  sources?: EmbedPlayerSource[]
): EmbedPlayer => {
  const scaled =
    dimensions && dimensions.width > 0
      ? (dimensions.height / dimensions.width) * 480
      : 250;

  return {
    height: Math.min(250, Math.round(scaled)),
    kind: "gif",
    label,
    playerUri,
    ratio: "video",
    ...(sources ? { sources } : {})
  };
};

const giphyGif = (gifId: string): EmbedPlayer =>
  gifFrame("GIPHY", `https://i.giphy.com/media/${gifId}/200.webp`);

/**
 * Players that replace a link card. Video and audio iframes stay paused until
 * the reader starts them. GIFs loop muted.
 */
export const parseEmbedPlayerFromUrl = (
  raw: string,
  parentHost = "hey.xyz"
): EmbedPlayer | null => {
  const sanitized = sanitizeHttpUrl(
    raw.includes("://") ? raw : `https://${raw}`
  );

  if (!sanitized) {
    return null;
  }

  let url: URL;

  try {
    url = new URL(sanitized);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();

  if (host === "youtu.be") {
    const videoId = url.pathname.split("/")[1];

    if (videoId) {
      return youtubePlayer(
        videoId,
        parseYouTubeStart(url.searchParams.get("t")),
        false
      );
    }
  }

  if (
    host === "www.youtube.com" ||
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com"
  ) {
    const [, page, shortOrLiveId] = url.pathname.split("/");
    const isShort = page === "shorts";
    const isLive = page === "live";
    const videoId =
      isShort || isLive ? shortOrLiveId : url.searchParams.get("v");

    if (videoId) {
      return youtubePlayer(
        videoId,
        parseYouTubeStart(url.searchParams.get("t")),
        isShort
      );
    }
  }

  if (
    host === "twitch.tv" ||
    host === "www.twitch.tv" ||
    host === "m.twitch.tv"
  ) {
    const [, channelOrVideo, clipOrId, id] = url.pathname.split("/");
    const parent = encodeURIComponent(parentHost);

    if (channelOrVideo === "videos" && clipOrId) {
      return {
        kind: "iframe",
        label: "Twitch",
        playerUri: `https://player.twitch.tv/?video=${encodeURIComponent(clipOrId)}&parent=${parent}&autoplay=false`,
        ratio: "video"
      };
    }

    if (clipOrId === "clip" && id) {
      return {
        kind: "iframe",
        label: "Twitch",
        playerUri: `https://clips.twitch.tv/embed?clip=${encodeURIComponent(id)}&parent=${parent}&autoplay=false`,
        ratio: "video"
      };
    }

    if (channelOrVideo) {
      return {
        kind: "iframe",
        label: "Twitch",
        playerUri: `https://player.twitch.tv/?channel=${encodeURIComponent(channelOrVideo)}&parent=${parent}&autoplay=false`,
        ratio: "video"
      };
    }
  }

  if (host === "open.spotify.com") {
    const [, typeOrLocale, idOrType, id] = url.pathname.split("/");
    const kind =
      idOrType && (typeOrLocale === "playlist" || idOrType === "playlist")
        ? "playlist"
        : idOrType && (typeOrLocale === "album" || idOrType === "album")
          ? "album"
          : idOrType && (typeOrLocale === "track" || idOrType === "track")
            ? "track"
            : idOrType && (typeOrLocale === "episode" || idOrType === "episode")
              ? "episode"
              : idOrType && (typeOrLocale === "show" || idOrType === "show")
                ? "show"
                : null;

    if (kind) {
      const embedId = id ?? idOrType;
      const tall = kind === "playlist" || kind === "album";

      return {
        height: tall ? 380 : 232,
        kind: "iframe",
        label: "Spotify",
        playerUri: `https://open.spotify.com/embed/${kind}/${embedId}`,
        ratio: "video"
      };
    }
  }

  if (host === "soundcloud.com" || host === "www.soundcloud.com") {
    const [, user, trackOrSets, setId] = url.pathname.split("/");

    if (user && trackOrSets) {
      const isSet = trackOrSets === "sets" && Boolean(setId);

      return {
        height: isSet ? 380 : 165,
        kind: "iframe",
        label: "SoundCloud",
        playerUri: `https://w.soundcloud.com/player/?url=${encodeURIComponent(sanitized)}&auto_play=false&visual=false&hide_related=true`,
        ratio: "video"
      };
    }
  }

  if (host === "music.apple.com") {
    const pathParams = url.pathname.split("/");
    const type = pathParams[2];
    const songId = url.searchParams.get("i");

    if (
      pathParams.length === 5 &&
      (type === "playlist" || type === "album" || type === "song")
    ) {
      const embedUri = `https://embed.music.apple.com${url.pathname}${songId ? `?i=${encodeURIComponent(songId)}` : ""}`;
      const isSong = type === "song" || (type === "album" && Boolean(songId));

      return {
        height: isSong ? 150 : 380,
        kind: "iframe",
        label: "Apple Music",
        playerUri: embedUri,
        ratio: "video"
      };
    }
  }

  if (host === "vimeo.com" || host === "www.vimeo.com") {
    const videoId = url.pathname.split("/")[1];

    if (videoId) {
      return {
        kind: "iframe",
        label: "Vimeo",
        playerUri: `https://player.vimeo.com/video/${encodeURIComponent(videoId)}`,
        ratio: "video"
      };
    }
  }

  if (host === "giphy.com" || host === "www.giphy.com") {
    const [, gifs, nameAndId] = url.pathname.split("/");

    if (gifs === "gifs" && nameAndId) {
      const gifId = nameAndId.split("-").pop();

      if (gifId) {
        return giphyGif(gifId);
      }
    }
  }

  if (GIPHY_MEDIA_HOST.test(host)) {
    const [, media, trackingOrId, idOrFilename, filename] =
      url.pathname.split("/");

    if (media === "media") {
      if (idOrFilename && GIF_FILENAME.test(idOrFilename) && trackingOrId) {
        return giphyGif(trackingOrId);
      }

      if (filename && GIF_FILENAME.test(filename) && idOrFilename) {
        return giphyGif(idOrFilename);
      }
    }
  }

  if (host === "i.giphy.com" || host === "www.i.giphy.com") {
    const [, mediaOrFilename, filename] = url.pathname.split("/");

    if (mediaOrFilename === "media" && filename) {
      return giphyGif(filename.split(".")[0] ?? "");
    }

    if (mediaOrFilename) {
      return giphyGif(mediaOrFilename.split(".")[0] ?? "");
    }
  }

  const tenor = parseTenorGif(url);

  if (tenor) {
    return gifFrame("Tenor", tenor.playerUri, tenor.dimensions, tenor.sources);
  }

  const klipy = parseKlipyGif(url);

  if (klipy) {
    return gifFrame("KLIPY", klipy.playerUri, klipy.dimensions, klipy.sources);
  }

  if (host === "flickr.com" || host === "www.flickr.com") {
    const path = url.pathname.replace(/\/+$/, "").split("/").filter(Boolean);

    if (
      path.length === 4 &&
      path[0] === "photos" &&
      path[2] === "albums" &&
      path[3]
    ) {
      return {
        kind: "iframe",
        label: "Flickr",
        playerUri: `https://embedr.flickr.com/photosets/${path[3]}`,
        ratio: "video"
      };
    }

    if (
      path.length === 3 &&
      path[0] === "groups" &&
      path[2] === "pool" &&
      path[1]
    ) {
      return {
        kind: "iframe",
        label: "Flickr",
        playerUri: `https://embedr.flickr.com/groups/${path[1]}`,
        ratio: "video"
      };
    }

    return null;
  }

  if (host === "flic.kr") {
    const [, type, encoded] = url.pathname.split("/");

    if (!encoded) {
      return null;
    }

    let id = 0n;

    for (const char of encoded) {
      const index = FLICKR_BASE58.indexOf(char);

      if (index < 0) {
        return null;
      }

      id = id * 58n + BigInt(index);
    }

    if (type === "go") {
      const formatted = `${id}`;

      return {
        kind: "iframe",
        label: "Flickr",
        playerUri: `https://embedr.flickr.com/groups/${formatted.slice(0, -2)}@N${formatted.slice(-2)}`,
        ratio: "video"
      };
    }

    if (type === "s") {
      return {
        kind: "iframe",
        label: "Flickr",
        playerUri: `https://embedr.flickr.com/photosets/${id}`,
        ratio: "video"
      };
    }

    return null;
  }

  if (BANDCAMP_HOST.test(host)) {
    const section = url.pathname.split("/")[1];

    if (section === "album" || section === "track") {
      return {
        kind: "iframe",
        label: "Bandcamp",
        playerUri: `https://bandcamp.com/EmbeddedPlayer/url=${encodeURIComponent(url.href)}/size=large/bgcol=ffffff/linkcol=0687f5/minimal=true/transparent=true/`,
        ratio: "square"
      };
    }

    return null;
  }

  if (FREEMIX_HOSTS.has(host)) {
    const segments = url.pathname.split("/").filter(Boolean);

    if (
      segments[0] === "track" &&
      segments.length === 3 &&
      segments[1] &&
      segments[2] &&
      FREEMIX_RKEY.test(segments[2])
    ) {
      return {
        height: 175,
        kind: "iframe",
        label: "FreeMix",
        playerUri: `https://${host}/embed/${segments[1]}/${segments[2]}`,
        ratio: "video"
      };
    }
  }

  return null;
};
