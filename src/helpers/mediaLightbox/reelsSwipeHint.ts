import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";

const isMobileReelsViewport = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia(MOBILE_MAX_WIDTH_QUERY).matches;
};

/** Show once per Reels open on mobile when there is another slide to reach. */
export const shouldShowReelsSwipeHint = (postCount: number): boolean =>
  postCount > 1 && isMobileReelsViewport();
