import { SITE_URL } from "@/data/constants";

const EMBED_FRAME_HOSTS = [
  "dailymotion.com",
  "embed.reddit.com",
  "embed.spotify.com",
  "geo.dailymotion.com",
  "instagram.com",
  "open.spotify.com",
  "player.soundcloud.com",
  "player.twitch.tv",
  "player.vimeo.com",
  "platform.twitter.com",
  "reddit.com",
  "redditmedia.com",
  "soundcloud.com",
  "syndication.twitter.com",
  "tiktok.com",
  "twitch.tv",
  "twitter.com",
  "vimeo.com",
  "x.com",
  "youtube-nocookie.com",
  "youtube.com"
] as const;

const isHostMatch = (hostname: string, allowedHost: string): boolean =>
  hostname === allowedHost || hostname.endsWith(`.${allowedHost}`);

const isHeyOwnedHost = (hostname: string): boolean => {
  if (hostname === "hey.xyz" || hostname.endsWith(".hey.xyz")) {
    return true;
  }

  try {
    const siteHost = new URL(SITE_URL).hostname.toLowerCase();
    return hostname === siteHost || hostname.endsWith(`.${siteHost}`);
  } catch {
    return false;
  }
};

export const isAllowedEmbedFrameUrl = (raw: string): boolean => {
  const trimmed = raw.trim();

  if (!trimmed) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");

    if (!hostname || isHeyOwnedHost(hostname)) {
      return false;
    }

    return EMBED_FRAME_HOSTS.some((host) => isHostMatch(hostname, host));
  } catch {
    return false;
  }
};
