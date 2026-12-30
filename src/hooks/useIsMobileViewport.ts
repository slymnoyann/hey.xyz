import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { useMediaQuery } from "@/hooks/browserHooks";

const useIsMobileViewport = (): boolean =>
  useMediaQuery(MOBILE_MAX_WIDTH_QUERY);

export default useIsMobileViewport;
