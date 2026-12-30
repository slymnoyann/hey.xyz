import { LENS_MEDIA_THUMBNAIL_URL } from "@/data/constants";

/**
 * The Lens thumbnail CDN is a third-party, undocumented service. When it fails
 * the `<img>` falls back to the raw Grove blob: the page still renders, but the
 * visitor pays for a multi-megabyte PNG. Counting that fallback is the signal
 * for deciding whether to turn `VITE_GROVE_MEDIA_THUMBNAILS` off.
 *
 * Size-based detection is not possible here: the CDN sends no
 * `Timing-Allow-Origin`, so cross-origin resource timings report
 * `encodedBodySize` as 0 and an "answered with the original" check would never
 * fire. Only the error path is observable, so only that is reported.
 */
const THUMBNAIL_HOST = new URL(LENS_MEDIA_THUMBNAIL_URL).host;
const reportedHosts = new Set<string>();

const hostOf = (url: string | undefined | null): string | null => {
  if (!url) {
    return null;
  }

  try {
    return new URL(url).host;
  } catch {
    return null;
  }
};

/** Record that a proxied image failed and the raw Grove blob was used instead. */
export const reportThumbnailFallback = (
  failedSrc: string | undefined
): void => {
  const host = hostOf(failedSrc);

  if (!host || host !== THUMBNAIL_HOST || reportedHosts.has(host)) {
    return;
  }

  // One event per page load: a broken CDN would otherwise flood the stream.
  reportedHosts.add(host);

  if (typeof umami === "undefined") {
    return;
  }

  umami.track("media_fallback", { host });
};

export const resetThumbnailReportsForTests = (): void => {
  reportedHosts.clear();
};
