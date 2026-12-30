const naturalSizeByUri = new Map<string, { height: number; width: number }>();

const LENS_TRANSFORM_SEGMENT = /\/tr:[^/]+(?=\/|$)/g;

/** Stable key so Lens 520/1000 snapshot URLs share one measured aspect. */
export const getFeedAttachmentNaturalSizeCacheKey = (uri: string): string => {
  const trimmed = uri.trim();

  if (!trimmed) {
    return "";
  }

  return trimmed.replace(LENS_TRANSFORM_SEGMENT, "");
};

export const readFeedAttachmentNaturalSize = (
  uri?: string | null
): { height: number; width: number } | null => {
  if (!uri) {
    return null;
  }

  return (
    naturalSizeByUri.get(getFeedAttachmentNaturalSizeCacheKey(uri)) ?? null
  );
};

export const writeFeedAttachmentNaturalSize = (
  uri: string,
  size: { height: number; width: number }
): void => {
  const key = getFeedAttachmentNaturalSizeCacheKey(uri);

  if (!key || size.width <= 0 || size.height <= 0) {
    return;
  }

  naturalSizeByUri.set(key, {
    height: size.height,
    width: size.width
  });
};
