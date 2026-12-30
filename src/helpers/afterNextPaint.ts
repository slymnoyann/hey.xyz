/** rAF never fires in a hidden tab, where nothing waits to be painted either. */
const FALLBACK_MS = 100;

/**
 * Runs `callback` once the frame of the current event is on screen.
 *
 * A tap is answered when that frame paints. Work the tap only sets off (warming
 * the page behind a link, mounting dialogs nobody asked for yet) used to run
 * inside the event and held the frame back; it goes here instead.
 */
export const afterNextPaint = (callback: () => void): (() => void) => {
  let task = 0;

  const cancel = (): void => {
    cancelAnimationFrame(frame);
    window.clearTimeout(task);
    window.clearTimeout(fallback);
  };
  const run = (): void => {
    cancel();
    callback();
  };
  // The frame callback itself still runs before the paint; the task after it
  // does not.
  const frame = requestAnimationFrame(() => {
    task = window.setTimeout(run, 0);
  });
  const fallback = window.setTimeout(run, FALLBACK_MS);

  return cancel;
};
