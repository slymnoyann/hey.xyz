import { useSyncExternalStore } from "react";
import {
  isHeyRouteLcpSettled,
  subscribeHeyRouteLcpSettled
} from "@/helpers/heyRouteLcp";

const subscribeIdle = (): (() => void) => () => {};
const getSnapshot = isHeyRouteLcpSettled;
const getServerSnapshot = (): boolean => true;

/** True when the route LCP image has loaded, failed, or the wait timed out. */
const useHeyRouteLcpSettled = (shouldWait: boolean): boolean => {
  const settled = useSyncExternalStore(
    shouldWait ? subscribeHeyRouteLcpSettled : subscribeIdle,
    getSnapshot,
    getServerSnapshot
  );

  if (!shouldWait) {
    return true;
  }

  return settled;
};

export default useHeyRouteLcpSettled;
