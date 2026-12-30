import { afterNextPaint } from "@/helpers/afterNextPaint";

/**
 * A finger that stays down this long without the browser taking the gesture is
 * a press. A swipe is claimed for scrolling sooner, and a tap lifts later.
 */
const TOUCH_PRESS_MS = 40;
const LISTENER_OPTIONS = { capture: true, passive: true } as const;

/**
 * Runs warm-up work for a press on a link, after the press itself has painted.
 *
 * Every swipe starts with a `pointerdown` too, on whatever the finger lands on.
 * Warming right there wrote to the caches and sent requests for a page nobody
 * asked for, inside the event that starts the scroll. A touch therefore has to
 * last a moment or lift in place, and `pointercancel` (the browser scrolls)
 * drops the work.
 */
export const onPressIntent = (
  { pointerType }: { pointerType: string },
  warm: () => void
): void => {
  if (pointerType !== "touch") {
    afterNextPaint(warm);
    return;
  }

  const stop = (): void => {
    window.clearTimeout(timer);
    window.removeEventListener("pointercancel", stop, LISTENER_OPTIONS);
    window.removeEventListener("pointerup", confirm, LISTENER_OPTIONS);
  };
  const confirm = (): void => {
    stop();
    afterNextPaint(warm);
  };
  const timer = window.setTimeout(confirm, TOUCH_PRESS_MS);

  window.addEventListener("pointercancel", stop, LISTENER_OPTIONS);
  window.addEventListener("pointerup", confirm, LISTENER_OPTIONS);
};
