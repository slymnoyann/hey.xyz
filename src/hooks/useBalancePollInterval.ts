import { useEffect, useState } from "react";
import { useVisibilityChange } from "@/hooks/browserHooks";

/** Fast while a top-up or payment surface has just opened. */
const FAST_POLL_MS = 3000;
/** After this long the balance rarely changes on its own; poll gently. */
const FAST_WINDOW_MS = 60_000;
const SLOW_POLL_MS = 15_000;

/**
 * Poll interval for balance reads on payment surfaces (tip, collect, super
 * follow/join, top-up). Polls every 3 s for the first minute — when a deposit
 * is most likely to land — then every 15 s, and not at all while the tab is
 * hidden. A surface left open no longer fires a no-cache query every 3 s.
 */
const useBalancePollInterval = (): number => {
  const documentVisible = useVisibilityChange();
  const [isFastWindow, setIsFastWindow] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsFastWindow(false);
    }, FAST_WINDOW_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  if (!documentVisible) {
    return 0;
  }

  return isFastWindow ? FAST_POLL_MS : SLOW_POLL_MS;
};

/**
 * Polls a balance only while someone is short of funds and a deposit would
 * change what they see. With enough balance the first answer is all it takes.
 */
export const usePollWhileShortOfFunds = (
  {
    startPolling,
    stopPolling
  }: { startPolling: (interval: number) => void; stopPolling: () => void },
  isShort: boolean
): void => {
  const interval = useBalancePollInterval();

  useEffect(() => {
    if (!isShort || interval === 0) {
      return;
    }

    startPolling(interval);

    return stopPolling;
  }, [interval, isShort, startPolling, stopPolling]);
};

export default useBalancePollInterval;
