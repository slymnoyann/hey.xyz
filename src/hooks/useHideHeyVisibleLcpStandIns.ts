import { useLayoutEffect } from "react";
import { hideHeyVisibleLcpStandIns } from "@/helpers/hideHeyVisibleLcpStandIns";

const useHideHeyVisibleLcpStandIns = (hasReplacement: boolean): void => {
  useLayoutEffect(() => {
    if (!hasReplacement) {
      return;
    }

    hideHeyVisibleLcpStandIns();
  }, [hasReplacement]);
};

export default useHideHeyVisibleLcpStandIns;
