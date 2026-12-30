const FALLBACK_MS = 64;

/** Runs once in the next frame, or shortly after when frames are paused. */
export const afterNextFrame = (callback: () => void): (() => void) => {
  const cancel = () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timeout);
  };
  const run = () => {
    cancel();
    callback();
  };
  const frame = requestAnimationFrame(run);
  const timeout = window.setTimeout(run, FALLBACK_MS);

  return cancel;
};
