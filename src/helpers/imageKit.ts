import {
  GROVE_MEDIA_THUMBNAILS_ENABLED,
  GROVE_THUMBNAIL_WIDTHS,
  IPFS_GATEWAY,
  LENS_MEDIA_SNAPSHOT_URL,
  LENS_MEDIA_THUMBNAIL_URL,
  STORAGE_NODE_URL
} from "@/data/constants";

const LENS_TRANSFORM_PREFIX = "tr:";
const GROVE_DEFAULT_THUMBNAIL_WIDTH = 768;
const GROVE_MAX_THUMBNAIL_WIDTH =
  GROVE_THUMBNAIL_WIDTHS[GROVE_THUMBNAIL_WIDTHS.length - 1];
const GROVE_BLOB_PATH = /^[0-9a-f]{64}$/i;
/** Avatar-sized requests only; larger media keeps its original. */
const IPFS_MAX_THUMBNAIL_WIDTH = 384;
const IPFS_FILE_URL = new RegExp(
  `^${IPFS_GATEWAY.replaceAll(".", "\\.")}/[A-Za-z0-9]{46,}$`
);
const getLensSnapshotAssetPath = (url: string): string => {
  const splitUrl = url.split("/");
  const lensIndex = splitUrl.indexOf("lens");

  if (lensIndex === -1) {
    return splitUrl[splitUrl.length - 1] ?? "";
  }

  const pathSegments = splitUrl.slice(lensIndex + 1).filter(Boolean);

  if (pathSegments.length === 0) {
    return "";
  }

  const lastSegment = pathSegments[pathSegments.length - 1];

  if (lastSegment.startsWith(LENS_TRANSFORM_PREFIX)) {
    return pathSegments[pathSegments.length - 2] ?? lastSegment;
  }

  return lastSegment;
};

const getExistingTransform = (url: string): string | null => {
  const segments = url.split("/");

  return (
    segments.find((segment) => segment.startsWith(LENS_TRANSFORM_PREFIX)) ??
    null
  );
};

const getTransformWidth = (transform: string): number | null => {
  const match = transform.match(/w-(\d+)/);

  return match ? Number(match[1]) : null;
};

const shouldSkipTransform = (
  existingTransform: string,
  requestedTransform: string
): boolean => {
  if (existingTransform === requestedTransform) {
    return true;
  }

  const existingWidth = getTransformWidth(existingTransform);
  const requestedWidth = getTransformWidth(requestedTransform);

  if (existingWidth === null || requestedWidth === null) {
    return false;
  }

  // A wider snapshot can satisfy a smaller width request, but never skip when
  // the caller asks for an explicit format/quality transform (f-webp, q-*, …).
  if (/,f-|,q-|,bl-/.test(requestedTransform)) {
    return false;
  }

  return existingWidth >= requestedWidth;
};

/**
 * Grove blobs are `<storage>/<64 hex>`. Anything with a query string, an
 * extension, or a trailing segment is left alone: the thumbnail CDN answers
 * those with a 302, which costs an extra round trip for nothing.
 */
const isGroveBlobUrl = (url: string): boolean => {
  const prefix = `${STORAGE_NODE_URL}/`;

  if (!url.startsWith(prefix)) {
    return false;
  }

  return GROVE_BLOB_PATH.test(url.slice(prefix.length));
};

/**
 * Pick the smallest thumbnail bucket that still covers the requested width.
 * Rounding down would soften images, so `w-780` asks for the largest bucket.
 * Above it the CDN is not trusted: 1024 has been observed returning the
 * untouched original, so requests clamp to 768.
 */
export const resolveGroveThumbnailWidth = (
  requestedTransform: string
): number => {
  const requestedWidth = getTransformWidth(requestedTransform);

  if (requestedWidth === null) {
    return GROVE_DEFAULT_THUMBNAIL_WIDTH;
  }

  const bucket = GROVE_THUMBNAIL_WIDTHS.find(
    (width) => width >= requestedWidth
  );

  return bucket ?? GROVE_MAX_THUMBNAIL_WIDTH;
};

const groveThumbnailUrl = (url: string, requestedTransform: string): string => {
  const width = resolveGroveThumbnailWidth(requestedTransform);
  // Deliberately not encoded: the CDN expects the raw URL inside the path and
  // answers an encoded URL with 302.
  // Smallest bucket is 128 (see GROVE_THUMBNAIL_WIDTHS). Do not route tiny
  // transforms through `/media-proxy` here — Vite has no PHP proxy, so icons
  // 404 → default.png.
  return `${LENS_MEDIA_THUMBNAIL_URL}/thumbnailDimension${width}/${url}`;
};

const imageKit = (url: string, name?: string): string => {
  if (!url) {
    return "";
  }

  if (!name) {
    return url;
  }

  if (GROVE_MEDIA_THUMBNAILS_ENABLED && isGroveBlobUrl(url)) {
    return groveThumbnailUrl(url, name);
  }

  // The gateway only serves originals: one 42px avatar was 602 KB. The
  // thumbnail CDN resizes gateway files too, and redirects to the original when
  // it cannot, so small images go through it.
  if (
    GROVE_MEDIA_THUMBNAILS_ENABLED &&
    IPFS_FILE_URL.test(url) &&
    resolveGroveThumbnailWidth(name) <= IPFS_MAX_THUMBNAIL_WIDTH
  ) {
    return groveThumbnailUrl(url, name);
  }

  if (!url.includes(LENS_MEDIA_SNAPSHOT_URL)) {
    return url;
  }

  const existingTransform = getExistingTransform(url);

  if (existingTransform && shouldSkipTransform(existingTransform, name)) {
    return url;
  }

  const path = getLensSnapshotAssetPath(url);

  if (!path) {
    return url;
  }

  return `${LENS_MEDIA_SNAPSHOT_URL}/${name}/${path}`;
};

export default imageKit;
