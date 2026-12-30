export interface NormalizedProfileExternalLink {
  href: string;
  label: string;
}

const TRACKING_QUERY_KEYS = new Set([
  "fbclid",
  "gclid",
  "ref",
  "s",
  "t",
  "utm_campaign",
  "utm_content",
  "utm_medium",
  "utm_source",
  "utm_term"
]);

/**
 * Normalizes a profile `x` or `website` attribute into a clean external URL
 * and human-readable label (no double slashes, no leading `/`, no tracking
 * query parameters like `?t=...&s=09`).
 */
export const normalizeProfileExternalLink = (
  attribute: "website" | "x",
  rawValue: string
): NormalizedProfileExternalLink | null => {
  const trimmed = rawValue.trim();

  if (!trimmed) {
    return null;
  }

  if (attribute === "x") {
    const withoutProtocol = trimmed
      .replace(/^https?:\/\//i, "")
      .replace(/^(?:www\.|mobile\.)?(?:x|twitter)\.com\//i, "")
      .replace(/^[@/]+/, "");
    const handle = withoutProtocol.split(/[/?#]/)[0]?.trim() ?? "";

    if (!handle) {
      return null;
    }

    return {
      href: `https://x.com/${handle}`,
      label: `@${handle}`
    };
  }

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^\/+/, "")}`;

  try {
    const parsed = new URL(candidate);
    for (const key of [...parsed.searchParams.keys()]) {
      if (TRACKING_QUERY_KEYS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }

    const cleanHref = parsed.toString();
    const cleanHost = parsed.host.replace(/^www\./i, "");
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    const cleanSearch = parsed.search;

    return {
      href: cleanHref,
      label: `${cleanHost}${cleanPath}${cleanSearch}`
    };
  } catch {
    const stripped = trimmed.replace(/^https?:\/\//i, "").replace(/^\/+/, "");

    if (!stripped) {
      return null;
    }

    return {
      href: `https://${stripped}`,
      label: stripped
    };
  }
};
