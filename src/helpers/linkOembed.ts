import type { LinkUnfurlPayload } from "@/helpers/linkUnfurl";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";

interface PlatformOembedRoute {
  endpoint: string;
  roots: string[];
}

/**
 * Official oEmbed endpoints for platforms that block generic HTML unfurl. The
 * endpoint prefix is stored with its hosts so route matching and host
 * detection can never drift apart.
 */
const PLATFORM_OEMBED_ROUTES: PlatformOembedRoute[] = [
  {
    endpoint: "https://www.youtube.com/oembed?format=json&maxwidth=480&url=",
    roots: ["youtube.com", "youtu.be", "youtube-nocookie.com"]
  },
  // X status URLs are resolved on the server (`/unfurl` → publish.x.com).
  // Calling oEmbed from the browser sends the reader's IP to X and fails CORS.
  { endpoint: "https://www.tiktok.com/oembed?url=", roots: ["tiktok.com"] },
  { endpoint: "https://open.spotify.com/oembed?url=", roots: ["spotify.com"] }
];

const matchPlatformOembedEndpoint = (hostname: string): string | null => {
  const host = hostname.toLowerCase().replace(/\.$/, "");

  for (const route of PLATFORM_OEMBED_ROUTES) {
    for (const root of route.roots) {
      if (host === root || host.endsWith(`.${root}`)) {
        return route.endpoint;
      }
    }
  }

  return null;
};

const resolvePlatformOembedRoute = (
  url: string
): { endpoint: string; sanitized: string } | null => {
  const sanitized = sanitizeHttpUrl(url);
  if (!sanitized) {
    return null;
  }

  let hostname: string;
  try {
    hostname = new URL(sanitized).hostname;
  } catch {
    return null;
  }

  const endpoint = matchPlatformOembedEndpoint(hostname);
  return endpoint ? { endpoint, sanitized } : null;
};

/**
 * True when the url resolves through a platform oEmbed endpoint. Those
 * responses carry a `thumbnail_url`, so the rich layout can be reserved before
 * the network round-trip finishes instead of growing the card afterwards.
 */
export const isPlatformOembedUrl = (url: string): boolean =>
  resolvePlatformOembedRoute(url) !== null;

/**
 * Returns the platform oEmbed request url, or null when the url should use
 * `/unfurl` instead.
 */
export const buildPlatformOembedRequestUrl = (url: string): string | null => {
  const route = resolvePlatformOembedRoute(url);
  if (!route) {
    return null;
  }

  return `${route.endpoint}${encodeURIComponent(route.sanitized)}`;
};

const asTrimmedString = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed || null;
};

export const mapOembedToLinkUnfurlPayload = (
  value: unknown
): LinkUnfurlPayload | null => {
  if (!value || typeof value !== "object") {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const title = asTrimmedString(raw.title);
  const thumbnailUrl = asTrimmedString(raw.thumbnail_url);
  const providerName = asTrimmedString(raw.provider_name);
  const authorName = asTrimmedString(raw.author_name);
  const description = asTrimmedString(raw.description) ?? authorName;

  if (title === "TikTok - Make Your Day") {
    return null;
  }

  if (!title && !thumbnailUrl) {
    return null;
  }

  return {
    ...(description ? { description } : {}),
    ...(providerName ? { provider_name: providerName } : {}),
    ...(thumbnailUrl ? { thumbnail_url: thumbnailUrl } : {}),
    ...(title ? { title } : {})
  };
};

export const fetchPlatformOembed = async (
  url: string,
  signal?: AbortSignal
): Promise<LinkUnfurlPayload | null> => {
  const requestUrl = buildPlatformOembedRequestUrl(url);
  if (!requestUrl) {
    return null;
  }

  try {
    const response = await fetch(requestUrl, {
      headers: { accept: "application/json" },
      method: "GET",
      signal
    });

    if (!response.ok) {
      return null;
    }

    const payload: unknown = await response.json();
    return mapOembedToLinkUnfurlPayload(payload);
  } catch {
    return null;
  }
};
