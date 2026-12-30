import { useEffect, useState } from "react";
import { isPageSettled, whenPageSettled } from "@/helpers/whenPageSettled";

/** True once the first page view has painted its content (whenPageSettled). */
const usePageSettled = (): boolean => {
  const [settled, setSettled] = useState(isPageSettled);

  useEffect(() => {
    if (settled) {
      return;
    }

    let cancelled = false;

    void whenPageSettled().then(() => {
      if (!cancelled) {
        setSettled(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [settled]);

  return settled;
};

export default usePageSettled;
