const POST_PATH_PATTERN = /\/posts\/([A-Za-z0-9]+)(?:\/|$|\?|#)/i;
const SLUG_ONLY_PATTERN = /^[A-Za-z0-9]+$/;

const ALLOWED_HOSTS = new Set([
  "hey.xyz",
  "www.hey.xyz",
  "localhost",
  "127.0.0.1"
]);

/** Slug from a Hey post URL. Bare slugs are ignored so plain words are not quotes. */
export const heyPostSlugFromLink = (value: string): string | null => {
  if (!/\/posts\//i.test(value)) {
    return null;
  }

  return parseHeyPostSlugFromUrl(value);
};

export const parseHeyPostSlugFromUrl = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (SLUG_ONLY_PATTERN.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();

    if (!ALLOWED_HOSTS.has(host) && !host.endsWith(".hey.xyz")) {
      return null;
    }

    const match = url.pathname.match(POST_PATH_PATTERN);
    return match?.[1] ?? null;
  } catch {
    const match = trimmed.match(POST_PATH_PATTERN);
    return match?.[1] ?? null;
  }
};

export default parseHeyPostSlugFromUrl;
