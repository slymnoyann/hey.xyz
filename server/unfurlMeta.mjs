import { isIP } from "node:net";

export const UNFURL_MAX_BODY_BYTES = 524_288;
/** Wall clock for DNS, connect, body, and redirects together. */
export const UNFURL_TIMEOUT_MS = 4_000;
export const UNFURL_ACCEPT_HEADER =
  "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8";
export const UNFURL_ACCEPT_LANGUAGE_HEADER = "en-US,en;q=0.9";

export const unfurlBodyHasClosedHead = (body) =>
  String(body).toLowerCase().includes("</head>");

export const unfurlResponseCacheControl = (kind) => {
  switch (kind) {
    case "ok":
      return "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400";
    case "missing":
      return "public, max-age=60, s-maxage=300, stale-while-revalidate=60";
    case "held":
      return "public, max-age=300, s-maxage=3600, stale-while-revalidate=300";
    case "invalid":
      return "public, max-age=300, s-maxage=86400";
    default:
      return "no-store";
  }
};

/**
 * Anti-bot interstitials are identified by markers: several CDNs answer HTTP
 * 200 with a challenge page instead of a 4xx. Those pages carry no Open Graph
 * tags, so without this they would be classified as a permanent miss and cached
 * as one, even though retrying later is the correct response.
 */
const UNFURL_CHALLENGE_SIGNATURES = [
  "just a moment",
  "challenge-platform",
  "cf-chl",
  "attention required",
  "enable javascript and cookies to continue",
  "_incapsula_resource",
  "px-captcha",
  "captcha-delivery.com",
  "vercel security checkpoint",
  "access to this page has been denied",
  "challenge verification",
  "the request could not be satisfied",
  "bir dakika lütfen",
  "bir dakika lutfen"
];

/** The marker that made a 2xx page look like an anti-bot interstitial. */
export const unfurlChallengeSignature = (body) => {
  const lower = String(body).toLowerCase();

  return (
    UNFURL_CHALLENGE_SIGNATURES.find((signature) =>
      lower.includes(signature)
    ) ?? null
  );
};

export const unfurlBodyLooksLikeChallenge = (body) =>
  unfurlChallengeSignature(body) !== null;

/**
 * Machine-readable cause for an upstream 502.
 *
 * "Upstream fetch failed" covered DNS misses, private-IP refusals, origin bot
 * walls and timeouts alike, so a local 502 was impossible to diagnose without
 * instrumenting the handler. Dev responses now carry this `reason` (plus a
 * short `detail`) instead of collapsing four root causes into one body.
 */
export const unfurlHttpFailureReason = (status) => {
  if (status === 403) {
    return "http-403";
  }

  if (status === 429) {
    return "http-429";
  }

  if (status >= 500) {
    return "http-5xx";
  }

  return `http-${status}`;
};

export const unfurlClassifyHttpStatus = (status, body) => {
  if (status === 0) {
    return "upstream";
  }

  if (status === 403 || status === 429 || status >= 500) {
    return "upstream";
  }

  if (status < 200 || status >= 300 || !body) {
    return "missing";
  }

  if (unfurlBodyLooksLikeChallenge(body)) {
    return "upstream";
  }

  return "ok";
};

const PRIVATE_IPV4 =
  /^(?:127\.|10\.|192\.168\.|169\.254\.|0\.)|^(?:172\.(?:1[6-9]|2\d|3[0-1])\.)|^(?:100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)|^(?:198\.1[89]\.)/;

export const UNFURL_MAX_URL_LENGTH = 2048;

export const normalizeUnfurlTargetUrl = (raw) => {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed || trimmed.length > UNFURL_MAX_URL_LENGTH) {
    return null;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  if (parsed.username || parsed.password) {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || !isUnfurlHostAllowed(host)) {
    return null;
  }

  const port = parsed.port
    ? Number(parsed.port)
    : parsed.protocol === "https:"
      ? 443
      : 80;
  const isDefaultPort =
    (parsed.protocol === "https:" && port === 443) ||
    (parsed.protocol === "http:" && port === 80);
  if (!isDefaultPort) {
    return null;
  }

  parsed.hash = "";
  parsed.hostname = host;

  return parsed.toString();
};

export const isUnfurlHostAllowed = (host) => {
  if (host === "localhost" || host.endsWith(".localhost")) {
    return false;
  }

  if (
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".lan")
  ) {
    return false;
  }

  if (isIP(host)) {
    return isUnfurlPublicIp(host);
  }

  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(
    host
  );
};

export const isUnfurlPublicIp = (ip) => {
  const version = isIP(ip);
  if (version === 4) {
    return !PRIVATE_IPV4.test(ip);
  }

  if (version === 6) {
    const lower = ip.toLowerCase();
    return (
      lower !== "::1" &&
      !lower.startsWith("fc") &&
      !lower.startsWith("fd") &&
      !lower.startsWith("fe80")
    );
  }

  return false;
};

const decodeHtmlText = (value) => {
  if (!value) {
    return null;
  }

  const decoded = value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_match, digits) => {
      const code = Number.parseInt(digits, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
  const trimmed = decoded.replace(/\s+/g, " ").trim();

  return trimmed || null;
};

const clipUnfurlText = (value, max = 160) => {
  if (!value) {
    return null;
  }

  if (value.length <= max) {
    return value;
  }

  return `${value.slice(0, max - 1).trimEnd()}…`;
};

const firstNonEmpty = (...candidates) => {
  for (const candidate of candidates) {
    if (typeof candidate !== "string") {
      continue;
    }
    const trimmed = candidate.trim();
    if (trimmed) {
      return trimmed;
    }
  }

  return null;
};

const collectMetaMap = (html) => {
  const map = {};
  const metaTagPattern = /<meta\b[^>]*>/gi;
  let match = metaTagPattern.exec(html);

  while (match) {
    const tag = match[0];
    const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
    const content = contentMatch?.[1]?.trim() ?? "";
    if (content) {
      for (const attr of ["property", "name", "itemprop"]) {
        const keyMatch = tag.match(
          new RegExp(`\\b${attr}\\s*=\\s*["']([^"']*)["']`, "i")
        );
        const key = keyMatch?.[1]?.trim().toLowerCase() ?? "";
        if (key && map[key] === undefined) {
          map[key] = content;
        }
      }
    }
    match = metaTagPattern.exec(html);
  }

  return map;
};

const documentTitle = (html) => {
  const match = html.match(/<title\b[^>]*>(.*?)<\/title>/is);
  return decodeHtmlText(match?.[1] ?? "");
};

const firstHeading = (html) => {
  const match = html.match(/<h1\b[^>]*>(.*?)<\/h1>/is);
  return decodeHtmlText(match?.[1]?.replace(/<[^>]+>/g, " ") ?? "");
};

const firstMeaningfulParagraph = (html) => {
  const pattern = /<p\b[^>]*>(.*?)<\/p>/gis;
  let match = pattern.exec(html);

  while (match) {
    const text = decodeHtmlText(match[1].replace(/<[^>]+>/g, " "));
    if (text && text.length >= 40) {
      return text;
    }
    match = pattern.exec(html);
  }

  return null;
};

const linkHrefByRel = (html, rel) => {
  const pattern = /<link\b[^>]*>/gi;
  let match = pattern.exec(html);
  const target = rel.toLowerCase();

  while (match) {
    const tag = match[0];
    const relMatch = tag.match(/\brel\s*=\s*["']([^"']*)["']/i);
    const relValue = relMatch?.[1]?.toLowerCase() ?? "";
    const tokens = relValue.split(/\s+/).filter(Boolean);
    if (tokens.includes(target)) {
      const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']*)["']/i);
      const href = hrefMatch?.[1]?.trim() ?? "";
      if (href) {
        return href;
      }
    }
    match = pattern.exec(html);
  }

  return null;
};

const parsePositiveInt = (value) => {
  const match = String(value ?? "")
    .trim()
    .match(/^\d+/);
  if (!match) {
    return null;
  }
  const number = Number.parseInt(match[0], 10);
  return Number.isFinite(number) && number > 0 ? number : null;
};

const firstLargeImageSrc = (html) => {
  const pattern = /<img\b[^>]*>/gi;
  let match = pattern.exec(html);

  while (match) {
    const tag = match[0];
    const srcMatch = tag.match(/\bsrc\s*=\s*["']([^"']*)["']/i);
    const src = srcMatch?.[1]?.trim() ?? "";
    if (!src || src.toLowerCase().startsWith("data:")) {
      match = pattern.exec(html);
      continue;
    }

    const width = parsePositiveInt(
      tag.match(/\bwidth\s*=\s*["']?(\d+)/i)?.[1] ?? ""
    );
    const height = parsePositiveInt(
      tag.match(/\bheight\s*=\s*["']?(\d+)/i)?.[1] ?? ""
    );
    if (width !== null && width < 200) {
      match = pattern.exec(html);
      continue;
    }
    if (height !== null && height < 200) {
      match = pattern.exec(html);
      continue;
    }
    if (width === null && height === null) {
      match = pattern.exec(html);
      continue;
    }

    return src;
  }

  return null;
};

const jsonLdImageValue = (value) => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || null;
  }

  if (!value || typeof value !== "object") {
    return null;
  }

  if (typeof value.url === "string" && value.url.trim()) {
    return value.url.trim();
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const resolved = jsonLdImageValue(item);
      if (resolved) {
        return resolved;
      }
    }
  }

  return null;
};

const walkJsonLd = (data, visitor) => {
  if (!data || typeof data !== "object") {
    return;
  }

  if (Array.isArray(data)) {
    for (const item of data) {
      walkJsonLd(item, visitor);
    }
    return;
  }

  visitor(data);
  if (data["@graph"]) {
    walkJsonLd(data["@graph"], visitor);
  }
};

const collectJsonLdFields = (html) => {
  const fields = {
    description: null,
    headline: null,
    image: null,
    name: null,
    provider: null
  };
  const pattern =
    /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match = pattern.exec(html);

  while (match) {
    const raw = match[1]?.trim() ?? "";
    if (!raw) {
      match = pattern.exec(html);
      continue;
    }

    let decoded;
    try {
      decoded = JSON.parse(raw);
    } catch {
      match = pattern.exec(html);
      continue;
    }

    walkJsonLd(decoded, (item) => {
      if (!fields.headline && typeof item.headline === "string") {
        fields.headline = item.headline.trim() || null;
      }

      if (!fields.name && typeof item.name === "string") {
        const typeName = String(item["@type"] ?? "").toLowerCase();
        if (!typeName.includes("organization")) {
          fields.name = item.name.trim() || null;
        }
      }

      if (!fields.description && typeof item.description === "string") {
        fields.description = item.description.trim() || null;
      }

      if (!fields.image) {
        fields.image = jsonLdImageValue(item.image);
      }

      if (!fields.provider) {
        const publisher = item.publisher ?? item.provider;
        if (
          publisher &&
          typeof publisher === "object" &&
          typeof publisher.name === "string"
        ) {
          fields.provider = publisher.name.trim() || null;
        }
      }
    });

    match = pattern.exec(html);
  }

  return fields;
};

const resolveRelativeUrl = (value, baseUrl) => {
  try {
    return new URL(value, baseUrl).toString();
  } catch {
    return value;
  }
};

const resolveDocumentBaseUrl = (html, pageUrl) => {
  const match = html.match(/<base\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>/i);
  const href = match?.[1]?.trim() ?? "";
  if (!href) {
    return pageUrl;
  }

  const resolved = normalizeUnfurlTargetUrl(resolveRelativeUrl(href, pageUrl));
  return resolved ?? pageUrl;
};

export const parseUnfurlMetaFromHtml = (html, baseUrl) => {
  const slice = html.slice(0, UNFURL_MAX_BODY_BYTES);
  const meta = collectMetaMap(slice);
  const jsonLd = collectJsonLdFields(slice);
  const documentBase = resolveDocumentBaseUrl(slice, baseUrl);

  const title = decodeHtmlText(
    firstNonEmpty(
      meta["og:title"],
      meta["twitter:title"],
      documentTitle(slice),
      jsonLd.headline,
      jsonLd.name,
      firstHeading(slice)
    )
  );
  const description = clipUnfurlText(
    decodeHtmlText(
      firstNonEmpty(
        meta["og:description"],
        meta["twitter:description"],
        meta.description,
        jsonLd.description,
        firstMeaningfulParagraph(slice)
      )
    )
  );
  const provider = decodeHtmlText(
    firstNonEmpty(meta["og:site_name"], jsonLd.provider)
  );
  const image = firstNonEmpty(
    meta["og:image:secure_url"],
    meta["og:image"],
    meta["og:image:url"],
    meta["twitter:image"],
    meta["twitter:image:src"],
    linkHrefByRel(slice, "image_src"),
    jsonLd.image,
    firstLargeImageSrc(slice)
  );
  const thumbnailUrl = image
    ? normalizeUnfurlTargetUrl(resolveRelativeUrl(image.trim(), documentBase))
    : null;

  if (!title && !thumbnailUrl) {
    return null;
  }

  return {
    description,
    provider_name: provider,
    thumbnail_url: thumbnailUrl,
    title
  };
};
