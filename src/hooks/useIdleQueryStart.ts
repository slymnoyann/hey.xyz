import { hashKey, type QueryKey, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { isQueryAskedFor } from "@/helpers/isQueryAskedFor";
import { scheduleIdle } from "@/helpers/scheduleIdle";

interface UseIdleQueryStartOptions {
  enabled: boolean;
  queryKey: QueryKey;
  /** The longest an idle moment is waited for. */
  timeoutMs: number;
}

/**
 * Whether a list that can wait may send its request: at the first idle moment,
 * or at once when the answer is already here or on its way (the landing page or
 * a press on the link asked for it). Waiting then only kept a skeleton over a
 * list the browser had: up to 1.5 s, on every visit to the page.
 */
const useIdleQueryStart = ({
  enabled,
  queryKey,
  timeoutMs
}: UseIdleQueryStartOptions): boolean => {
  const queryClient = useQueryClient();
  const [isIdle, setIsIdle] = useState(false);
  // Another key is another request to wait for.
  const keyHash = hashKey(queryKey);

  useEffect(() => {
    setIsIdle(false);

    if (!enabled) {
      return;
    }

    return scheduleIdle(() => setIsIdle(true), { timeoutMs });
  }, [enabled, keyHash, timeoutMs]);

  return enabled && (isIdle || isQueryAskedFor(queryClient, queryKey));
};

export default useIdleQueryStart;
