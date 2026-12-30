import { Regex } from "@/data/regex";

const MAX_METADATA_TAGS = 10;
const MAX_TAG_LENGTH = 50;

const isValidTopicBody = (body: string): boolean => {
  if (!body.length || body.length > MAX_TAG_LENGTH) {
    return false;
  }

  if (/^0x[a-fA-F0-9]{40}$/i.test(body)) {
    return false;
  }

  return /^[\dA-Za-z]\w{0,49}$/.test(body);
};

/** Normalize a hashtag token to a Lens metadata tag (no `#`, lowercase). */
export const normalizeHashtagToken = (value: string): string | null => {
  const withoutHash = value.trim().replace(/^#+/, "");

  if (!isValidTopicBody(withoutHash)) {
    return null;
  }

  return withoutHash.toLowerCase();
};

/** Normalize a cashtag token (no `$`, lowercase). */
export const normalizeCashtagToken = (value: string): string | null => {
  const withoutDollar = value.trim().replace(/^\$+/, "");

  if (!withoutDollar.length || withoutDollar.length > MAX_TAG_LENGTH) {
    return null;
  }

  // Cashtags must start with a letter (not `$100`).
  if (!/^[A-Za-z][A-Za-z0-9]{0,49}$/.test(withoutDollar)) {
    return null;
  }

  return withoutDollar.toLowerCase();
};

const collectTopicTags = (
  content: string,
  pattern: RegExp,
  normalize: (raw: string) => string | null,
  seen: Set<string>,
  tags: string[],
  maxTags = MAX_METADATA_TAGS
): void => {
  const matcher = new RegExp(pattern.source, pattern.flags);

  for (const match of content.matchAll(matcher)) {
    if (tags.length >= maxTags) {
      return;
    }

    const token = normalize(match[1] ?? match[0]);

    if (!token || seen.has(token)) {
      continue;
    }

    seen.add(token);
    tags.push(token);
  }
};

/** Unique hashtags from post content for metadata `tags` (order preserved). */
export const extractHashtagsFromContent = (
  content?: string | null
): string[] => {
  if (!content) {
    return [];
  }

  const seen = new Set<string>();
  const tags: string[] = [];

  collectTopicTags(content, Regex.hashtag, normalizeHashtagToken, seen, tags);

  return tags;
};

/** Unique hashtags from post content with no publish-time tag cap. */
export const extractHashtagsFromContentUnlimited = (
  content?: string | null
): string[] => {
  if (!content) {
    return [];
  }

  const seen = new Set<string>();
  const tags: string[] = [];

  collectTopicTags(
    content,
    Regex.hashtag,
    normalizeHashtagToken,
    seen,
    tags,
    Number.POSITIVE_INFINITY
  );

  return tags;
};

/** Unique cashtags + hashtags for metadata `tags` (hashtags first, then cashtags). */
export const extractTopicTagsFromContent = (
  content?: string | null
): string[] => {
  if (!content) {
    return [];
  }

  const seen = new Set<string>();
  const tags: string[] = [];

  collectTopicTags(content, Regex.hashtag, normalizeHashtagToken, seen, tags);
  collectTopicTags(content, Regex.cashtag, normalizeCashtagToken, seen, tags);

  return tags;
};

/**
 * When the search box is a single hashtag (`#robot`) or cashtag (`$BASE`),
 * return the bare token for `searchQuery`; otherwise null.
 */
export const resolveSearchTopicToken = (query: string): string | null => {
  const trimmed = query.trim();

  if (/\s/.test(trimmed)) {
    return null;
  }

  if (trimmed.startsWith("#")) {
    return normalizeHashtagToken(trimmed);
  }

  if (trimmed.startsWith("$")) {
    return normalizeCashtagToken(trimmed);
  }

  return null;
};

/** Raw `metadata.tags` from a Lens post metadata union (if present). */
export const readPostMetadataTags = (
  metadata: unknown
): unknown[] | undefined => {
  if (!metadata || typeof metadata !== "object" || !("tags" in metadata)) {
    return undefined;
  }

  const tags = (metadata as { tags?: unknown }).tags;
  return Array.isArray(tags) ? tags : undefined;
};

/**
 * Unique topic tags for SEO (`keywords` / `article:tag`).
 * Metadata tags first, then hashtags and cashtags from content.
 */
export const resolvePostSeoKeywords = (
  metadataTags?: readonly unknown[] | null,
  content?: string | null
): string[] => {
  const seen = new Set<string>();
  const tags: string[] = [];

  const pushToken = (raw: string) => {
    if (tags.length >= MAX_METADATA_TAGS) {
      return;
    }

    const token = normalizeHashtagToken(raw) ?? normalizeCashtagToken(raw);

    if (!token || seen.has(token)) {
      return;
    }

    seen.add(token);
    tags.push(token);
  };

  for (const tag of metadataTags ?? []) {
    if (typeof tag === "string") {
      pushToken(tag);
    }
  }

  for (const tag of extractTopicTagsFromContent(content)) {
    pushToken(tag);
  }

  return tags;
};
