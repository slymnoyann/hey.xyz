export const GOOGLE_NEWS_BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36";

const GOOGLE_NEWS_RETRY_STATUSES = new Set([
  403, 408, 425, 429, 500, 502, 503, 520
]);
const GOOGLE_NEWS_FETCH_ATTEMPTS = 3;
const GOOGLE_NEWS_FETCH_TIMEOUT_MS = 8_000;
const GOOGLE_NEWS_RETRY_DELAY_MS = 400;

export const googleNewsBrowserHeaders = (
  extra?: Record<string, string>
): Record<string, string> => ({
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,application/rss+xml;q=0.8,*/*;q=0.7",
  "Accept-Language": "en-US,en;q=0.9",
  Cookie: "CONSENT=YES+",
  "User-Agent": GOOGLE_NEWS_BROWSER_USER_AGENT,
  ...extra
});

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const isRetryableFetchError = (error: unknown): boolean => {
  if (error instanceof Error && error.name === "AbortError") {
    return true;
  }

  const message = error instanceof Error ? error.message : String(error);

  return (
    message.includes("error sending request") ||
    message.includes("connection") ||
    message.includes("aborted") ||
    message.includes("dns") ||
    message.includes("tls")
  );
};

export interface FetchGoogleNewsOptions {
  attempts?: number;
  retryStatuses?: ReadonlySet<number>;
  timeoutMs?: number;
}

export const fetchGoogleNews = async (
  url: string,
  init?: RequestInit,
  {
    attempts = GOOGLE_NEWS_FETCH_ATTEMPTS,
    retryStatuses = GOOGLE_NEWS_RETRY_STATUSES,
    timeoutMs = GOOGLE_NEWS_FETCH_TIMEOUT_MS
  }: FetchGoogleNewsOptions = {}
): Promise<Response> => {
  const headers = googleNewsBrowserHeaders(
    init?.headers as Record<string, string> | undefined
  );
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...init,
        headers,
        redirect: "follow",
        signal: init?.signal ?? controller.signal
      });

      if (
        response.ok ||
        !retryStatuses.has(response.status) ||
        attempt === attempts - 1
      ) {
        return response;
      }

      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;

      if (attempt === attempts - 1 || !isRetryableFetchError(error)) {
        throw error;
      }
    } finally {
      clearTimeout(timeoutId);
    }

    await wait(GOOGLE_NEWS_RETRY_DELAY_MS * (attempt + 1));
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Google News fetch failed");
};
