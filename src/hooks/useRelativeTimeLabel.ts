import { useCallback, useSyncExternalStore } from "react";
import formatRelativeOrAbsolute from "@/helpers/datetime/formatRelativeOrAbsolute";
import type { Locale } from "@/i18n/types";

/**
 * One shared minute clock for every relative timestamp on the page.
 *
 * Each feed card used to run its own `setInterval` and re-render its whole
 * header every minute — 120 timers on a long feed, staggered across the minute
 * so the work landed during scrolling, and still running for posts whose label
 * reads "14 Nov" and can never change. Here a single interval drives every
 * label, it stops while the tab is hidden and catches up the moment it is
 * shown, and a component re-renders only when its own label string changes.
 */
const TICK_MS = 60_000;

let now = Date.now();
let timer: number | null = null;
const listeners = new Set<() => void>();

const tick = (): void => {
  now = Date.now();

  for (const listener of listeners) {
    listener();
  }
};

const isHidden = (): boolean =>
  typeof document !== "undefined" && document.visibilityState === "hidden";

const start = (): void => {
  if (timer !== null || isHidden()) {
    return;
  }

  timer = window.setInterval(tick, TICK_MS);
};

const stop = (): void => {
  if (timer === null) {
    return;
  }

  window.clearInterval(timer);
  timer = null;
};

const handleVisibilityChange = (): void => {
  if (isHidden()) {
    stop();
    return;
  }

  tick();
  start();
};

const subscribe = (listener: () => void): (() => void) => {
  if (listeners.size === 0) {
    now = Date.now();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    start();
  }

  listeners.add(listener);

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      stop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  };
};

const readNow = (): number => now;

/** Current value of the shared clock, for callers that format it themselves. */
export const useSharedNow = (): number =>
  useSyncExternalStore(subscribe, readNow, Date.now);

/**
 * "3 min" / "2 h" / "14 Nov" for `timestamp`, kept current by the shared
 * clock. The snapshot is the formatted string, so a tick that leaves the label
 * unchanged does not re-render the caller.
 */
const useRelativeTimeLabel = (
  timestamp: Date | string | null | undefined,
  locale: Locale
): string => {
  const timeMs =
    timestamp == null
      ? Number.NaN
      : (timestamp instanceof Date ? timestamp : new Date(timestamp)).getTime();

  const getSnapshot = useCallback(
    () =>
      Number.isNaN(timeMs)
        ? ""
        : formatRelativeOrAbsolute(new Date(timeMs), locale, now),
    [locale, timeMs]
  );

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};

export default useRelativeTimeLabel;
