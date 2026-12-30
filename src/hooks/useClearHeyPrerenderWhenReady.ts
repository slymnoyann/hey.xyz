import { useEffect } from "react";
import clearHeyPrerenderAfterReady from "@/helpers/clearHeyPrerenderAfterReady";

/** Call when the route has meaningful content to replace SSR prerender. */
const useClearHeyPrerenderWhenReady = (isReady: boolean): void => {
  useEffect(() => {
    if (!isReady) {
      return;
    }

    clearHeyPrerenderAfterReady();
  }, [isReady]);
};

export default useClearHeyPrerenderWhenReady;
