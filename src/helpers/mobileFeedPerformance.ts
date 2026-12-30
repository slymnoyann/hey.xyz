/**
 * Side rail replaces the phone tab bar at iPad mini portrait (744×1133).
 * Keep in sync with `--breakpoint-md` in `src/styles.css`.
 */
export const TABLET_MIN_PX = 744;
export const MOBILE_MAX_WIDTH_QUERY = "(max-width: 743px)";
export const TABLET_MIN_WIDTH_QUERY = "(min-width: 744px)";
export const TABLET_MAX_WIDTH_QUERY =
  "(min-width: 744px) and (max-width: 1023px)";
export const COMPACT_COMPOSER_MAX_WIDTH_QUERY = "(max-width: 1023px)";

export type FeedViewportTier = "mobile" | "tablet" | "desktop";

interface ResolveFeedViewportTierInput {
  isMobile: boolean;
  isTablet: boolean;
}

export const resolveFeedViewportTier = ({
  isMobile,
  isTablet
}: ResolveFeedViewportTierInput): FeedViewportTier => {
  if (isMobile) {
    return "mobile";
  }

  if (isTablet) {
    return "tablet";
  }

  return "desktop";
};
