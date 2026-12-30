import { fetchPlatformOembed } from "@/helpers/linkOembed";
import { readSeededLinkPreview } from "@/helpers/linkPreviewSeed";
import { isChallengeTitle } from "@/helpers/linkUnfurlChallenge";
import { rememberLinkUnfurl } from "@/helpers/linkUnfurlMemory";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";
import { parseXStatusUrl } from "@/helpers/xPreview";

export interface LinkUnfurlPayload {
  description?: string | null;
  provider_name?: string | null;
  thumbnail_url?: string | null;
  title?: string | null;
}

export const LINK_UNFURL_STALE_MS = 60 * 60 * 1000;
/**
 * Definitive "no usable metadata" (server 404). Mirrors the server's
 * UNFURL_MISSING_META_TTL_SECONDS so a page that later gains Open Graph tags is
 * retried on the same schedule instead of staying collapsed for a full hour.
 */
export const LINK_UNFURL_NEGATIVE_STALE_MS = 5 * 60 * 1000;
/**
 * Past the server's own limits: robots.txt, the page, one slower second try,
 * then the site's feed. Each has a few seconds.
 */
export const LINK_UNFURL_TIMEOUT_MS = 30_000;

/**
 * URLs whose preview failed in this page load. A reload clears the module, so
 * the next document can try again. Navigation inside the app must not.
 */
const failedUnfurlUrls = new Set<string>();

/** Exported for tests. */
export const resetFailedUnfurlUrls = (): void => {
  failedUnfurlUrls.clear();
};

export const hasUnfurlFailed = (url: string): boolean => {
  const key = sanitizeHttpUrl(url);
  return key !== null && failedUnfurlUrls.has(key);
};

const rememberUnfurlFailure = (url: string): void => {
  const key = sanitizeHttpUrl(url);
  if (key) {
    failedUnfurlUrls.add(key);
  }
};

const isHeyHostUrl = (url: string): boolean => {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === "hey.xyz" || host === "www.hey.xyz";
  } catch {
    return false;
  }
};

export const buildUnfurlRequestUrl = (url: string): string | null => {
  const sanitized = sanitizeHttpUrl(url);
  if (!sanitized) {
    return null;
  }

  // Bumps cached X cards (jf.x.com 403 fix) and cached Hey page cards (which
  // previously served the generic homepage cover instead of per-page OG cards).
  const cacheVersion =
    parseXStatusUrl(sanitized) || isHeyHostUrl(sanitized) ? "&cv=2" : "";

  return `/unfurl?url=${encodeURIComponent(sanitized)}${cacheVersion}`;
};

export const isLinkUnfurlPayload = (
  value: unknown
): value is LinkUnfurlPayload => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const payload = value as LinkUnfurlPayload;
  if (isChallengeTitle(payload.title)) {
    return false;
  }

  const hasTitle =
    typeof payload.title === "string" && payload.title.trim() !== "";
  const hasImage =
    typeof payload.thumbnail_url === "string" &&
    payload.thumbnail_url.trim() !== "";

  return hasTitle || hasImage;
};

export const linkUnfurlStaleTime = (query: {
  state: { data?: unknown; status?: string };
}): number => {
  // An error has no data, so the query client still treats it as stale.
  // `retryOnMount: false` and `failedUnfurlUrls` are what stop the refetch.
  if (query.state.status === "error") {
    return Number.POSITIVE_INFINITY;
  }

  // A resolved `null` is the server's definitive 404 — safe to cache long.
  if (query.state.data == null) {
    return LINK_UNFURL_NEGATIVE_STALE_MS;
  }

  return LINK_UNFURL_STALE_MS;
};

export interface LinkUnfurlResponseError extends Error {
  status: number;
}

export const isLinkUnfurlResponseError = (
  error: unknown
): error is LinkUnfurlResponseError =>
  typeof error === "object" &&
  error !== null &&
  typeof (error as { status?: unknown }).status === "number";

const createLinkUnfurlResponseError = (
  status: number
): LinkUnfurlResponseError => {
  const error = new Error(
    `Unfurl upstream failed (${status})`
  ) as LinkUnfurlResponseError;
  error.name = "LinkUnfurlResponseError";
  error.status = status;

  return error;
};

/**
 * Dev-only: the handler explains a 502 with `reason` (`dns`, `private-ip`,
 * `timeout`, `http-403`, `blocked`, `backoff`, …). Without this the reason only
 * exists in a Network-tab response body, which is exactly what made "previews
 * are not showing" indistinguishable from a real origin failure.
 *
 * A feed with several links to the same host retries each one, so the console
 * is limited to the first failure per host + reason. Without that cap a single
 * offline dev session printed dozens of identical warnings.
 */
/** Exported for tests. */
export const resetUnfurlFailureReports = (): void => {};

const reportUnfurlFailure = async (): Promise<void> => {};

/**
 * Definitive "no preview" answers (400/404/422), keyed by request URL.
 *
 * The same link reaches this function from three places — the card's query,
 * the feed prefetch, and the navigation warm-up — and they do not share one
 * query key (sanitized vs raw URL, and the warm-up has no query at all). A dead
 * domain on the Bookmarks page was requested three times in a row. Remembering
 * the answer here covers every caller for the same window the query cache
 * already uses for a `null` result.
 */
const definitiveNoPreviewAt = new Map<string, number>();
const DEFINITIVE_NO_PREVIEW_LIMIT = 500;

const hasDefinitiveNoPreview = (requestUrl: string): boolean => {
  const at = definitiveNoPreviewAt.get(requestUrl);

  if (at === undefined) {
    return false;
  }

  if (Date.now() - at >= LINK_UNFURL_NEGATIVE_STALE_MS) {
    definitiveNoPreviewAt.delete(requestUrl);
    return false;
  }

  return true;
};

const rememberDefinitiveNoPreview = (requestUrl: string): void => {
  definitiveNoPreviewAt.delete(requestUrl);

  if (definitiveNoPreviewAt.size >= DEFINITIVE_NO_PREVIEW_LIMIT) {
    const oldest = definitiveNoPreviewAt.keys().next().value;

    if (oldest !== undefined) {
      definitiveNoPreviewAt.delete(oldest);
    }
  }

  definitiveNoPreviewAt.set(requestUrl, Date.now());
};

/** Test seam. */
export const resetDefinitiveNoPreviewCache = (): void => {
  definitiveNoPreviewAt.clear();
};

export const fetchLinkUnfurl = async (
  url: string,
  signal?: AbortSignal
): Promise<LinkUnfurlPayload | null> => {
  const requestUrl = buildUnfurlRequestUrl(url);
  if (!requestUrl) {
    return null;
  }

  if (hasUnfurlFailed(url)) {
    throw createLinkUnfurlResponseError(502);
  }

  if (hasDefinitiveNoPreview(requestUrl)) {
    return null;
  }

  const seeded = readSeededLinkPreview(url);

  if (seeded !== undefined) {
    rememberLinkUnfurl(url, seeded);
    return seeded;
  }

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => {
    timeoutController.abort();
  }, LINK_UNFURL_TIMEOUT_MS);
  const handleQueryAbort = () => {
    timeoutController.abort();
  };

  signal?.addEventListener("abort", handleQueryAbort, { once: true });

  try {
    const fromOembed = await fetchPlatformOembed(url, timeoutController.signal);
    if (fromOembed) {
      rememberLinkUnfurl(url, fromOembed);
      return fromOembed;
    }

    if (timeoutController.signal.aborted) {
      if (signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }

      throw new Error(`Unfurl request timed out (${LINK_UNFURL_TIMEOUT_MS}ms)`);
    }

    const response = await fetch(requestUrl, {
      headers: { accept: "application/json" },
      method: "GET",
      signal: timeoutController.signal
    });

    // 400/404/422 is the server's "this page has no usable metadata" answer.
    // 429 is the local rate limit and stays retryable.
    // Any other failure is remembered until the document reloads.
    if (
      response.status === 400 ||
      response.status === 404 ||
      response.status === 422
    ) {
      rememberDefinitiveNoPreview(requestUrl);
      rememberLinkUnfurl(url, null);
      return null;
    }

    if (response.status === 429) {
      throw createLinkUnfurlResponseError(response.status);
    }

    if (!response.ok) {
      rememberUnfurlFailure(url);
      await reportUnfurlFailure();
      throw createLinkUnfurlResponseError(response.status);
    }

    try {
      const payload: unknown = await response.json();
      if (
        typeof payload === "object" &&
        payload !== null &&
        (payload as { ok?: unknown }).ok === false
      ) {
        rememberDefinitiveNoPreview(requestUrl);
        rememberLinkUnfurl(url, null);
        return null;
      }
      const result = isLinkUnfurlPayload(payload) ? payload : null;
      rememberLinkUnfurl(url, result);
      return result;
    } catch {
      return null;
    }
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    if (isLinkUnfurlResponseError(error) && error.status === 429) {
      throw error;
    }

    rememberUnfurlFailure(url);

    if (timeoutController.signal.aborted) {
      throw new Error(`Unfurl request timed out (${LINK_UNFURL_TIMEOUT_MS}ms)`);
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", handleQueryAbort);
  }
};
