import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";

export const isDesktopViewport = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  return !window.matchMedia(MOBILE_MAX_WIDTH_QUERY).matches;
};
