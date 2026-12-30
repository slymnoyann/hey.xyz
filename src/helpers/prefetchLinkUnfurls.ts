import type { QueryClient } from "@tanstack/react-query";
import { appQueryClient } from "@/helpers/appQueryClient";
import {
  fetchLinkUnfurl,
  hasUnfurlFailed,
  LINK_UNFURL_STALE_MS,
  linkUnfurlStaleTime
} from "@/helpers/linkUnfurl";
import { readRememberedLinkUnfurl } from "@/helpers/linkUnfurlMemory";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";

export const LINK_UNFURL_QUERY_KEY = "linkUnfurl";
export const LINK_UNFURL_QUERY_VERSION = "v2";

export const linkUnfurlQueryKey = (url: string): [string, string, string] => [
  LINK_UNFURL_QUERY_KEY,
  LINK_UNFURL_QUERY_VERSION,
  url
];

const MAX_PREFETCH_URLS = 6;

const isUnfurlAlreadyWarm = (
  queryClient: QueryClient,
  url: string
): boolean => {
  const key = linkUnfurlQueryKey(url);
  const state = queryClient.getQueryState(key);

  if (state?.status === "error" || state?.fetchStatus === "fetching") {
    return true;
  }

  if (hasUnfurlFailed(url)) {
    return true;
  }

  return queryClient.getQueryData(key) !== undefined;
};

/** True while the shape of the card for this link is not known yet. */
const isUnfurlUnknown = (queryClient: QueryClient, url: string): boolean => {
  const key = linkUnfurlQueryKey(url);

  return (
    queryClient.getQueryData(key) === undefined &&
    queryClient.getQueryState(key)?.status !== "error" &&
    !hasUnfurlFailed(url) &&
    readRememberedLinkUnfurl(url) === null
  );
};

/** The links among these whose cards could still change their shape. */
export const unknownLinkUnfurls = (
  urls: readonly (null | string | undefined)[],
  queryClient: QueryClient = appQueryClient
): string[] =>
  [...new Set(urls.map((url) => (url ? sanitizeHttpUrl(url) : null)))].filter(
    (url): url is string => url !== null && isUnfurlUnknown(queryClient, url)
  );

/** Asks for these previews, or joins what is on its way; settles with the last. */
export const loadLinkUnfurls = (
  urls: readonly string[],
  queryClient: QueryClient = appQueryClient
): Promise<unknown> =>
  Promise.allSettled(
    urls.map((url) =>
      queryClient.prefetchQuery({
        gcTime: LINK_UNFURL_STALE_MS,
        queryFn: ({ signal }) => fetchLinkUnfurl(url, signal),
        queryKey: linkUnfurlQueryKey(url),
        retry: false,
        staleTime: linkUnfurlStaleTime
      })
    )
  );

export const prefetchLinkUnfurls = (
  urls: readonly (null | string | undefined)[],
  queryClient: QueryClient = appQueryClient,
  /** URLs warmed per call; a whole appended page passes more than the default. */
  limit: number = MAX_PREFETCH_URLS
): void => {
  const unique: string[] = [];
  const seen = new Set<string>();

  for (const raw of urls) {
    if (unique.length >= limit) {
      break;
    }

    if (!raw) {
      continue;
    }

    const sanitized = sanitizeHttpUrl(raw);
    if (!sanitized || seen.has(sanitized)) {
      continue;
    }

    seen.add(sanitized);

    if (isUnfurlAlreadyWarm(queryClient, sanitized)) {
      continue;
    }

    unique.push(sanitized);
  }

  for (const url of unique) {
    // Seed a remembered preview so the card paints it at once; the prefetch
    // below then only runs if that copy is stale.
    const remembered = readRememberedLinkUnfurl(url);

    if (remembered) {
      queryClient.setQueryData(linkUnfurlQueryKey(url), remembered.payload, {
        updatedAt: remembered.at
      });
    }

    void queryClient.prefetchQuery({
      gcTime: LINK_UNFURL_STALE_MS,
      queryFn: ({ signal }) => fetchLinkUnfurl(url, signal),
      queryKey: linkUnfurlQueryKey(url),
      retry: false,
      staleTime: linkUnfurlStaleTime
    });
  }
};
