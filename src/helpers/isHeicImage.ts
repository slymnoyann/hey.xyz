import {
  DEFAULT_AVATAR,
  LENS_MEDIA_THUMBNAIL_URL,
  PLACEHOLDER_IMAGE
} from "@/data/constants";

const THUMBNAIL_HOST = new URL(LENS_MEDIA_THUMBNAIL_URL).host;

const HEIC_BRANDS = new Set([
  "heic",
  "heif",
  "heix",
  "hevc",
  "hevx",
  "mif1",
  "msf1"
]);

const readFourCc = (bytes: Uint8Array, offset: number): string =>
  String.fromCharCode(
    bytes[offset] ?? 0,
    bytes[offset + 1] ?? 0,
    bytes[offset + 2] ?? 0,
    bytes[offset + 3] ?? 0
  );

export const isHeicImageBuffer = (
  bytes: Uint8Array | ArrayBuffer | undefined | null
): boolean => {
  const view = bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes;

  if (!view || view.length < 12) {
    return false;
  }

  if (readFourCc(view, 4) !== "ftyp") {
    return false;
  }

  return HEIC_BRANDS.has(readFourCc(view, 8));
};

/** Thumbnail CDN always answers with WebP, so HEIC conversion is pointless there. */
const isThumbnailCdnUrl = (src: string): boolean => {
  try {
    return new URL(src, "https://hey.local").host === THUMBNAIL_HOST;
  } catch {
    return false;
  }
};

export const shouldAttemptHeicConversion = (
  src: string | undefined | null
): boolean => {
  if (!src) {
    return false;
  }

  if (src.startsWith("blob:") || src.startsWith("data:")) {
    return false;
  }

  if (src === PLACEHOLDER_IMAGE || src === DEFAULT_AVATAR) {
    return false;
  }

  if (isThumbnailCdnUrl(src)) {
    return false;
  }

  return !/\.(jpe?g|png|gif|webp|avif|svg)(\?|#|$)/i.test(src);
};
