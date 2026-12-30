const failedDecodeSrcs = new Set<string>();

/**
 * URLs already seen decoded. A probe allocates an image and looks its URL up in
 * the browser cache, and a page full of avatars repeats the same few URLs.
 */
const MAX_LOADED_SRCS = 500;
const loadedSrcs = new Set<string>();

const rememberLoadedSrc = (src: string): void => {
  if (loadedSrcs.size >= MAX_LOADED_SRCS) {
    loadedSrcs.clear();
  }

  loadedSrcs.add(src);
};

/**
 * An `<img>` with this `src` has loaded. With a `srcset` the browser picked some
 * other URL, so a probe for `src` alone says no, and the same picture faded in
 * from grey again on every page that shows it a second time.
 */
export const rememberLoadedImage = (
  src: string | undefined,
  currentSrc?: string
): void => {
  for (const url of [src, currentSrc]) {
    if (url && !failedDecodeSrcs.has(url)) {
      rememberLoadedSrc(url);
    }
  }
};

const probeImage = (src: string): HTMLImageElement | null => {
  if (typeof globalThis.Image === "undefined" || !src) {
    return null;
  }

  const probe = new globalThis.Image();
  probe.src = src;
  return probe;
};

/** True when the browser already has decoded bytes for this URL (memory/disk cache). */
export const isBrowserImageCached = (src: string | undefined): boolean => {
  if (!src) {
    return false;
  }

  if (loadedSrcs.has(src)) {
    return true;
  }

  const probe = probeImage(src);
  const isCached = Boolean(probe?.complete && probe.naturalWidth > 0);

  if (isCached) {
    rememberLoadedSrc(src);
  }

  return isCached;
};

export const markBrowserImageDecodeFailed = (src?: string): void => {
  if (!src) {
    return;
  }

  loadedSrcs.delete(src);
  failedDecodeSrcs.add(src);
};

/** Cached request finished but the browser could not decode pixels (HEIC, 404, …). */
export const isBrowserImageDecodeFailed = (
  src: string | undefined
): boolean => {
  if (!src) {
    return false;
  }

  if (failedDecodeSrcs.has(src)) {
    return true;
  }

  const probe = probeImage(src);

  return Boolean(probe?.complete && probe.naturalWidth === 0);
};
