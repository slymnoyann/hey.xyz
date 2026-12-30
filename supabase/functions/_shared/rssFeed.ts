import { XMLParser } from "npm:fast-xml-parser@4.5.1";
import { fetchGoogleNews } from "./googleNewsHttp.ts";
import {
  RSS_FALLBACK_WINDOW_MS,
  RSS_MAX_LOOKBACK_MS,
  RSS_PRIMARY_WINDOW_MS
} from "./heyLensConstants.ts";

export interface RssFeedItem {
  feedLabel: string;
  feedUrl: string;
  guid: string;
  link: string;
  rssLink: string;
  sourceName: string;
  sourceUrl?: string;
  summary?: string;
  title: string;
  publishedAt: Date;
}

interface RssFeedSource {
  label: string;
  url: string;
}

interface ItemSource {
  name: string;
  url?: string;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
  trimValues: true
});

const parseRssDate = (value: unknown): Date | null => {
  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
};

const normalizeItems = (rawItems: unknown): unknown[] => {
  if (!rawItems) {
    return [];
  }

  return Array.isArray(rawItems) ? rawItems : [rawItems];
};

const resolveItemSource = (
  item: Record<string, unknown>,
  title: string,
  feedLabel: string
): ItemSource => {
  const raw = item.source;
  let name = "";
  let url: string | undefined;

  if (typeof raw === "string") {
    name = raw.trim();
  } else if (raw && typeof raw === "object") {
    const sourceObject = raw as Record<string, unknown>;

    if (typeof sourceObject["#text"] === "string") {
      name = sourceObject["#text"].trim();
    }

    if (typeof sourceObject["@_url"] === "string") {
      url = sourceObject["@_url"].trim();
    }
  }

  if (!name) {
    const titleParts = title.split(" - ");

    if (titleParts.length >= 2) {
      name = titleParts[titleParts.length - 1]?.trim() ?? "";
    }
  }

  if (!name) {
    name = feedLabel;
  }

  return { name, url };
};

const cleanTitle = (title: string, sourceName: string): string => {
  const suffix = ` - ${sourceName}`;

  if (sourceName && title.endsWith(suffix)) {
    return title.slice(0, -suffix.length).trim();
  }

  return title;
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"'
};

const codePointOrEmpty = (match: string, code: number): string => {
  if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) {
    return match;
  }

  // Lone surrogates are not valid text and break downstream encoding.
  if (code >= 0xd800 && code <= 0xdfff) {
    return "";
  }

  try {
    return String.fromCodePoint(code);
  } catch {
    return match;
  }
};

/**
 * Google News titles can arrive double-escaped, so a published post would
 * carry literal `&#8217;` text. Decoding it at the source keeps translation
 * from ever seeing an entity it could split into `& #8217;`.
 */
const decodeHtmlEntities = (value: string): string => {
  if (!value.includes("&")) {
    return value;
  }

  return value
    .replace(/&#x([\da-f]+);/gi, (match, hex: string) =>
      codePointOrEmpty(match, Number.parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (match, dec: string) =>
      codePointOrEmpty(match, Number.parseInt(dec, 10))
    )
    .replace(
      /&([a-z][a-z\d]{1,31});/gi,
      (match, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? match
    );
};

const xmlText = (value: unknown): string => {
  if (typeof value === "string") {
    return value.trim();
  }

  if (value && typeof value === "object" && "#text" in value) {
    const text = (value as Record<string, unknown>)["#text"];

    if (typeof text === "string") {
      return text.trim();
    }
  }

  return "";
};

const resolveItemLink = (value: unknown): string => {
  if (typeof value === "string") {
    return value.trim();
  }

  let fallback = "";

  for (const raw of normalizeItems(value)) {
    if (typeof raw === "string") {
      if (!fallback) {
        fallback = raw.trim();
      }

      continue;
    }

    if (!raw || typeof raw !== "object") {
      continue;
    }

    const node = raw as Record<string, unknown>;
    const href =
      (typeof node["@_href"] === "string" && node["@_href"]) ||
      (typeof node["@_url"] === "string" && node["@_url"]) ||
      "";

    if (!href) {
      continue;
    }

    const rel = typeof node["@_rel"] === "string" ? node["@_rel"] : "";

    if (!rel || rel === "alternate") {
      return href.trim();
    }

    if (!fallback) {
      fallback = href.trim();
    }
  }

  return fallback;
};

const stripHtmlToPlainText = (raw: string): string =>
  decodeHtmlEntities(
    raw
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();

const extractItemSummary = (
  item: Record<string, unknown>
): string | undefined => {
  const raw =
    xmlText(item.description) ||
    xmlText(item.summary) ||
    xmlText(item["media:description"]);

  if (!raw) {
    return undefined;
  }

  const cleaned = stripHtmlToPlainText(raw);
  if (cleaned.length < 24) {
    return undefined;
  }

  return cleaned.length > 500 ? `${cleaned.slice(0, 497).trimEnd()}…` : cleaned;
};

export { isLowQualityRssHeadline } from "./rssCandidateOrder.ts";

const mapFeedItem = (
  item: Record<string, unknown>,
  source: RssFeedSource
): RssFeedItem | null => {
  const rawTitle = xmlText(item.title);
  const rssLink = resolveItemLink(item.link);
  const publishedAt =
    parseRssDate(item.pubDate) ??
    parseRssDate(item.published) ??
    parseRssDate(item.updated) ??
    parseRssDate(item["dc:date"]);

  if (!rawTitle || !rssLink || !publishedAt) {
    return null;
  }

  const itemSource = resolveItemSource(item, rawTitle, source.label);
  const title = cleanTitle(rawTitle, itemSource.name);
  const guid = xmlText(item.guid) || xmlText(item.id) || rssLink;
  const summary = extractItemSummary(item);

  return {
    feedLabel: source.label,
    feedUrl: source.url,
    guid: guid.trim().length > 0 ? guid.trim() : rssLink,
    link: rssLink,
    publishedAt,
    rssLink,
    sourceName: itemSource.name,
    sourceUrl: itemSource.url,
    ...(summary ? { summary } : {}),
    title
  };
};

/**
 * One feed must never hold up a run. The Google News defaults (3 attempts,
 * 8s each, 403 retried) let a single dead or slow feed cost ~25s; feeds get
 * one quick retry, 6s each, and a permanent answer (403/404/406/410) is not
 * retried at all. The Accept header asks for a feed: sites that negotiate on
 * it (cbsnews.com) answered the browser-page Accept with 406.
 */
const RSS_FETCH_OPTIONS = {
  attempts: 2,
  retryStatuses: new Set([408, 425, 429, 500, 502, 503, 504, 520, 522, 524]),
  timeoutMs: 6_000
} as const;
const RSS_ACCEPT =
  "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.8";

export const fetchRssFeedItems = async (
  source: RssFeedSource
): Promise<RssFeedItem[]> => {
  const response = await fetchGoogleNews(
    source.url,
    { headers: { Accept: RSS_ACCEPT }, method: "GET" },
    RSS_FETCH_OPTIONS
  );

  if (!response.ok) {
    throw new Error(
      `RSS fetch failed for ${source.url}: HTTP ${response.status}`
    );
  }

  const xml = await response.text();
  const parsed = parser.parse(xml) as Record<string, unknown>;
  const channel = parsed.rss as Record<string, unknown> | undefined;
  const rootChannel = channel?.channel as Record<string, unknown> | undefined;
  const atomFeed = parsed.feed as Record<string, unknown> | undefined;
  const rawItems = rootChannel
    ? normalizeItems(rootChannel.item)
    : atomFeed
      ? normalizeItems(atomFeed.entry)
      : [];

  const items: RssFeedItem[] = [];

  for (const rawItem of rawItems) {
    if (!rawItem || typeof rawItem !== "object") {
      continue;
    }

    const mapped = mapFeedItem(rawItem as Record<string, unknown>, source);

    if (mapped) {
      items.push(mapped);
    }
  }

  return items;
};

export const fetchAllRssItems = async (
  sources: readonly RssFeedSource[]
): Promise<RssFeedItem[]> => {
  const results = await Promise.allSettled(
    sources.map((source) => fetchRssFeedItems(source))
  );
  const items: RssFeedItem[] = [];
  const errors: string[] = [];

  for (const [index, result] of results.entries()) {
    if (result.status === "fulfilled") {
      items.push(...result.value);
      continue;
    }

    const message =
      result.reason instanceof Error
        ? result.reason.message
        : String(result.reason);
    errors.push(message);
    console.error("RSS feed fetch failed", {
      error: message,
      url: sources[index]?.url
    });
  }

  if (items.length === 0 && errors.length > 0) {
    throw new Error(errors.join("; "));
  }

  return items;
};

export const fetchRssItemsInBatches = async (
  sources: readonly RssFeedSource[],
  batchSize: number
): Promise<RssFeedItem[]> => {
  const items: RssFeedItem[] = [];
  const errors: string[] = [];
  const size = Math.max(1, batchSize);

  for (let index = 0; index < sources.length; index += size) {
    const batch = sources.slice(index, index + size);

    try {
      items.push(...(await fetchAllRssItems(batch)));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(message);
    }
  }

  if (items.length === 0 && errors.length > 0) {
    throw new Error(errors.join("; "));
  }

  return items;
};

export type RssWindowTier = "60m" | "6h" | "24h";

export interface RssItemSelection {
  item: RssFeedItem;
  windowStart: Date;
  windowTier: RssWindowTier;
}

const RSS_WINDOW_TIERS: { durationMs: number; tier: RssWindowTier }[] = [
  { durationMs: RSS_PRIMARY_WINDOW_MS, tier: "60m" },
  { durationMs: RSS_FALLBACK_WINDOW_MS, tier: "6h" },
  { durationMs: RSS_MAX_LOOKBACK_MS, tier: "24h" }
];

export const pickLatestUnpostedItemWithFallback = (
  items: readonly RssFeedItem[],
  windowEnd: Date,
  postedGuids: ReadonlySet<string>
): RssItemSelection | null => {
  const candidates = pickUnpostedItemCandidatesWithFallback(
    items,
    windowEnd,
    postedGuids
  );

  return candidates[0] ?? null;
};

export const pickUnpostedItemCandidatesWithFallback = (
  items: readonly RssFeedItem[],
  windowEnd: Date,
  postedGuids: ReadonlySet<string>
): RssItemSelection[] => {
  const seenGuids = new Set<string>();
  const candidates: RssItemSelection[] = [];

  for (const { durationMs, tier } of RSS_WINDOW_TIERS) {
    const windowStart = new Date(windowEnd.getTime() - durationMs);
    const eligible = items
      .filter(
        (item) =>
          item.publishedAt.getTime() >= windowStart.getTime() &&
          item.publishedAt.getTime() <= windowEnd.getTime() &&
          !postedGuids.has(item.guid) &&
          !seenGuids.has(item.guid)
      )
      .sort(
        (left, right) =>
          right.publishedAt.getTime() - left.publishedAt.getTime()
      );

    for (const item of eligible) {
      seenGuids.add(item.guid);
      candidates.push({ item, windowStart, windowTier: tier });
    }
  }

  return candidates;
};

export const normalizeRssTitleForDedup = (title: string): string =>
  title.replace(/\s+/g, " ").trim().toLowerCase();

export interface RssContentDedupEntry {
  item_link: string | null;
  item_title: string;
}

export const isDuplicateRssContent = (
  title: string,
  articleLink: string,
  recentPosts: readonly RssContentDedupEntry[]
): boolean => {
  const normalizedTitle = normalizeRssTitleForDedup(title);
  const normalizedLink = articleLink.trim().toLowerCase();

  for (const post of recentPosts) {
    if (normalizeRssTitleForDedup(post.item_title) === normalizedTitle) {
      return true;
    }

    const postedLink = post.item_link?.trim().toLowerCase() ?? "";

    if (postedLink.length > 0 && postedLink === normalizedLink) {
      return true;
    }
  }

  return false;
};

export const formatRssPostContent = (
  item: RssFeedItem,
  articleLink: string,
  cashtag?: string,
  oneLineSummary?: string | null
): string => {
  const suffix = cashtag ? `\n${cashtag}` : "";
  const cleanSummary = oneLineSummary?.trim();
  const body = cleanSummary
    ? `📰 ${decodeHtmlEntities(item.title)}\n\n${cleanSummary}\n\n${articleLink}${suffix}`
    : `📰 ${decodeHtmlEntities(item.title)}\n${articleLink}${suffix}`;
  return body.length > 25_000 ? body.slice(0, 25_000) : body;
};
