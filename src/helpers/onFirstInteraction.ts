import { scheduleIdle } from "@/helpers/scheduleIdle";

const INTERACTION_EVENTS = [
  "keydown",
  "pointerdown",
  "touchstart",
  "wheel"
] as const;

/** Past the tap that woke the page: its click and the frames that answer it. */
const AFTER_GESTURE_MS = 400;
const IDLE_TIMEOUT_MS = 1500;

/**
 * Runs `callback` once: at a quiet moment after the reader's first input, or
 * after `fallbackMs` without any. Returns a cancel function.
 *
 * Never inside the input itself. That made the first tap or swipe of every
 * visit, the one a reader judges the page by, wait for work it had not asked for.
 */
export const onFirstInteraction = (
  callback: () => void,
  { fallbackMs }: { fallbackMs: number }
): (() => void) => {
  let cancelIdle: (() => void) | null = null;

  const cancel = (): void => {
    cancelIdle?.();
    window.clearTimeout(timeoutId);

    for (const type of INTERACTION_EVENTS) {
      window.removeEventListener(type, run, { capture: true });
    }
  };

  const run = (): void => {
    cancel();
    cancelIdle = scheduleIdle(callback, {
      delayMs: AFTER_GESTURE_MS,
      timeoutMs: IDLE_TIMEOUT_MS
    });
  };

  for (const type of INTERACTION_EVENTS) {
    window.addEventListener(type, run, { capture: true, passive: true });
  }

  const timeoutId = window.setTimeout(run, fallbackMs);

  return cancel;
};
