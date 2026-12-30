/**
 * X (Twitter) post preview via the public oEmbed API.
 *
 *   GET https://publish.x.com/oembed?url=<post>&omit_script=1&dnt=true
 *
 * No API key. oEmbed does not return a photo, video poster, or avatar.
 * Call this from the link-meta server. The browser must not call publish.x.com:
 * the response is blocked by CORS, and the reader's IP would be sent to X.
 */

export interface XPreview {
  authorHandle: string;
  authorName: string;
  authorUrl: string;
  dateText?: string;
  description: string;
  /** Present for a consent-gated widgets.js embed. Do not render it by default. */
  embedHtml: string;
  hasMedia: boolean;
  id: string;
  siteName: "X";
  title: string;
  url: string;
}

export type XPreviewResult =
  | { ok: true; preview: XPreview }
  | {
      ok: false;
      reason: "error" | "not_found" | "not_x_status" | "unavailable";
      status?: number;
    };

export interface XPreviewLinkMeta {
  author?: string;
  description?: string;
  error?: "error" | "not_found" | "not_x_status" | "unavailable";
  image?: undefined;
  siteName?: "X";
  title?: string;
  url: string;
}

const X_HOSTS = new Set([
  "fixupx.com",
  "fixvx.com",
  "fxtwitter.com",
  "mobile.twitter.com",
  "mobile.x.com",
  "twitter.com",
  "vxtwitter.com",
  "www.twitter.com",
  "www.x.com",
  "x.com"
]);

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  hellip: "…",
  lt: "<",
  mdash: "—",
  nbsp: "\u00a0",
  ndash: "–",
  quot: '"'
};

export interface ParsedXStatusUrl {
  canonical: string;
  handle?: string;
  id: string;
}

/**
 * Recognizes an X post URL and returns its canonical form.
 * Drops /photo/1, /video/1 and query strings such as ?s=20.
 * Mirrors (fxtwitter, vxtwitter, fixupx, fixvx) become x.com.
 */
export const parseXStatusUrl = (
  input: string
): ParsedXStatusUrl | undefined => {
  let url: URL;

  try {
    url = new URL(input);
  } catch {
    return undefined;
  }

  if (!X_HOSTS.has(url.hostname.toLowerCase())) {
    return undefined;
  }

  const segments = url.pathname.split("/").filter(Boolean);
  let handle: string | undefined;
  let id: string | undefined;

  if (
    segments[0] === "i" &&
    segments[1] === "web" &&
    segments[2] === "status"
  ) {
    id = segments[3];
  } else if (segments[0] === "i" && segments[1] === "status") {
    id = segments[2];
  } else if (segments[1] === "status" || segments[1] === "statuses") {
    handle = segments[0];
    id = segments[2];
  }

  if (!id || !/^\d{1,19}$/.test(id)) {
    return undefined;
  }

  if (handle && !/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
    return undefined;
  }

  return {
    canonical: `https://x.com/${handle ?? "i"}/status/${id}`,
    ...(handle ? { handle } : {}),
    id
  };
};

export const decodeEntities = (value: string): string =>
  value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const codePoint =
        entity[1] === "x" || entity[1] === "X"
          ? Number.parseInt(entity.slice(2), 16)
          : Number.parseInt(entity.slice(1), 10);

      if (
        Number.isFinite(codePoint) &&
        codePoint >= 0 &&
        codePoint <= 0x10ffff
      ) {
        return String.fromCodePoint(codePoint);
      }

      return match;
    }

    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });

const stripTags = (html: string): string =>
  decodeEntities(html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""));

/**
 * oEmbed `html` looks like:
 *   <blockquote class="twitter-tweet"><p lang="tr" dir="ltr">TEXT</p>
 *   &mdash; Name (@handle) <a href="...">DATE</a></blockquote>
 */
export const parseOembedHtml = (
  html: string
): { dateText?: string; hasMedia: boolean; text: string } => {
  const paragraph = html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "";
  const hasMedia = /\bpic\.(?:twitter|x)\.com\/\w+/i.test(stripTags(paragraph));
  const text = stripTags(paragraph)
    .replace(/\s*\bpic\.(?:twitter|x)\.com\/\w+/gi, "")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
  const anchors = [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)];
  const lastAnchor = anchors.at(-1)?.[1];
  const dateText = lastAnchor
    ? stripTags(lastAnchor).trim() || undefined
    : undefined;

  return { ...(dateText ? { dateText } : {}), hasMedia, text };
};

const handleFromAuthorUrl = (authorUrl: string): string => {
  try {
    return new URL(authorUrl).pathname.split("/").filter(Boolean)[0] ?? "";
  } catch {
    return "";
  }
};

export interface XPreviewCache {
  get(
    key: string
  ): Promise<XPreviewResult | undefined> | XPreviewResult | undefined;
  set(key: string, value: XPreviewResult, ttlSeconds: number): unknown;
}

/** In-process cache. One server is enough; swap in Redis behind the same methods. */
export class MemoryCache implements XPreviewCache {
  private readonly entries = new Map<
    string,
    { expiresAt: number; value: XPreviewResult }
  >();

  private readonly max: number;

  constructor(max = 5000) {
    this.max = max;
  }

  get(key: string): XPreviewResult | undefined {
    const hit = this.entries.get(key);

    if (!hit) {
      return undefined;
    }

    if (Date.now() > hit.expiresAt) {
      this.entries.delete(key);
      return undefined;
    }

    return hit.value;
  }

  set(key: string, value: XPreviewResult, ttlSeconds: number): void {
    if (this.entries.size >= this.max) {
      const oldest = this.entries.keys().next().value;

      if (oldest !== undefined) {
        this.entries.delete(oldest);
      }
    }

    this.entries.set(key, {
      expiresAt: Date.now() + ttlSeconds * 1000,
      value
    });
  }
}

const defaultCache = new MemoryCache();

export interface FetchXPreviewOptions {
  cache?: XPreviewCache;
  fetchImpl?: typeof fetch;
  lang?: string;
  timeoutMs?: number;
  ttlSeconds?: number;
}

/**
 * Same-origin cover. The browser must not request jf.x.com itself: that host
 * answers 403 to third-party pages. `/x-post-image` fetches the PNG server-side.
 */
export const xStatusPreviewImageUrl = (statusId: string): string =>
  `/x-post-image/${statusId}.png`;

export const X_STATUS_CARD_PROVIDER = "X (formerly Twitter)";

const SUCCESS_TTL_SECONDS = 24 * 60 * 60;
const NEGATIVE_TTL_SECONDS = 60 * 60;

export const fetchXPreview = async (
  url: string,
  options: FetchXPreviewOptions = {}
): Promise<XPreviewResult> => {
  const parsed = parseXStatusUrl(url);

  if (!parsed) {
    return { ok: false, reason: "not_x_status" };
  }

  const {
    cache = defaultCache,
    fetchImpl = fetch,
    lang = "tr",
    timeoutMs = 8000,
    ttlSeconds = SUCCESS_TTL_SECONDS
  } = options;
  const key = `ximg:${parsed.id}:${lang}`;
  const cached = await cache.get(key);

  if (cached) {
    return cached;
  }

  const query = new URLSearchParams({
    dnt: "true",
    lang,
    omit_script: "1",
    url: parsed.canonical
  });

  let response: Response;

  try {
    response = await fetchImpl(`https://publish.x.com/oembed?${query}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch {
    return { ok: false, reason: "error" };
  }

  if (response.status === 404) {
    const missing: XPreviewResult = {
      ok: false,
      reason: "not_found",
      status: 404
    };
    await cache.set(key, missing, NEGATIVE_TTL_SECONDS);
    return missing;
  }

  if (response.status === 403) {
    const unavailable: XPreviewResult = {
      ok: false,
      reason: "unavailable",
      status: 403
    };
    await cache.set(key, unavailable, NEGATIVE_TTL_SECONDS);
    return unavailable;
  }

  if (!response.ok) {
    return { ok: false, reason: "error", status: response.status };
  }

  let body: { author_name?: string; author_url?: string; html?: string };

  try {
    body = (await response.json()) as {
      author_name?: string;
      author_url?: string;
      html?: string;
    };
  } catch {
    return { ok: false, reason: "error", status: response.status };
  }

  if (!body.html) {
    return { ok: false, reason: "error", status: response.status };
  }

  const { dateText, hasMedia, text } = parseOembedHtml(body.html);
  const authorUrl = body.author_url ?? "";
  const authorHandle = handleFromAuthorUrl(authorUrl) || parsed.handle || "";
  const authorName = body.author_name || authorHandle;
  const canonicalUrl = authorHandle
    ? `https://x.com/${authorHandle}/status/${parsed.id}`
    : parsed.canonical;
  const result: XPreviewResult = {
    ok: true,
    preview: {
      authorHandle,
      authorName,
      authorUrl: authorHandle ? `https://x.com/${authorHandle}` : authorUrl,
      description: text,
      embedHtml: body.html,
      hasMedia,
      id: parsed.id,
      siteName: "X",
      title: authorHandle ? `${authorName} (@${authorHandle})` : authorName,
      url: canonicalUrl,
      ...(dateText ? { dateText } : {})
    }
  };

  await cache.set(key, result, ttlSeconds);
  return result;
};

/** Maps an X preview onto the fields the link card already understands. */
export const toLinkMeta = (
  result: XPreviewResult,
  originalUrl: string
): XPreviewLinkMeta => {
  if (!result.ok) {
    return {
      description:
        result.reason === "not_found"
          ? "Bu gönderi silinmiş ya da bulunamıyor."
          : result.reason === "unavailable"
            ? "Bu gönderi korumalı bir hesaba ait veya görüntülenemiyor."
            : undefined,
      error: result.reason,
      image: undefined,
      title: result.reason === "not_x_status" ? undefined : "X gönderisi",
      url: originalUrl
    };
  }

  const preview = result.preview;

  return {
    author: preview.authorName,
    description: preview.dateText
      ? `${preview.description}\n\n${preview.dateText}`
      : preview.description,
    image: undefined,
    siteName: preview.siteName,
    title: preview.title,
    url: preview.url
  };
};
