const MAX_MEDIA_DIMENSION_PX = 16_384;

export const sanitizeMediaDimension = (
  value?: number | null
): number | undefined => {
  if (value == null || !Number.isFinite(value) || value <= 0) {
    return undefined;
  }

  return Math.min(Math.round(value), MAX_MEDIA_DIMENSION_PX);
};
