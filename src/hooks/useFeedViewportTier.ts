import { useMemo } from "react";
import {
  type FeedViewportTier,
  MOBILE_MAX_WIDTH_QUERY,
  resolveFeedViewportTier,
  TABLET_MAX_WIDTH_QUERY
} from "@/helpers/mobileFeedPerformance";
import { useMediaQuery } from "@/hooks/browserHooks";

const useFeedViewportTier = (): FeedViewportTier => {
  const isMobile = useMediaQuery(MOBILE_MAX_WIDTH_QUERY);
  const isTablet = useMediaQuery(TABLET_MAX_WIDTH_QUERY);

  return useMemo(
    () => resolveFeedViewportTier({ isMobile, isTablet }),
    [isMobile, isTablet]
  );
};

export default useFeedViewportTier;
