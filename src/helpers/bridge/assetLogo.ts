/**
 * Heuristics for keeping third-party token logos legible inside circular badges.
 *
 * LI.FI aggregates icons from dozens of hosts with conflicting assumptions:
 * - Financial Modeling Prep (`/image-stock/*`) publishes white-on-transparent
 *   wordmarks intended for dark surfaces, which turn into blank white circles
 *   on a light plate and clip horizontally under `object-cover`.
 * - Some hosts return 1×1 tracking pixels or tiny broken placeholders with
 *   HTTP 200, which bypass `onError` unless natural dimensions are checked.
 */

const DARK_PLATE_HOST_PATTERNS: readonly RegExp[] = [
  /^https?:\/\/(?:www\.)?financialmodelingprep\.com\/image-stock\//i
];

/** Minimum pixel dimension for a real logo (rejects 1×1 / broken placeholders). */
export const MIN_VALID_LOGO_DIMENSION_PX = 8;

/** Deviation from 1:1 above which `object-cover` visibly crops a wordmark. */
const NON_SQUARE_ASPECT_TOLERANCE = 0.12;

export const prefersDarkLogoPlate = (logoURI: string | null): boolean => {
  if (!logoURI) {
    return false;
  }

  return DARK_PLATE_HOST_PATTERNS.some((pattern) => pattern.test(logoURI));
};

export const isValidLogoDimensions = (
  naturalWidth: number,
  naturalHeight: number
): boolean =>
  naturalWidth >= MIN_VALID_LOGO_DIMENSION_PX &&
  naturalHeight >= MIN_VALID_LOGO_DIMENSION_PX;

export const isNonSquareLogo = (
  naturalWidth: number,
  naturalHeight: number
): boolean => {
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return false;
  }

  return (
    Math.abs(naturalWidth / naturalHeight - 1) > NON_SQUARE_ASPECT_TOLERANCE
  );
};
