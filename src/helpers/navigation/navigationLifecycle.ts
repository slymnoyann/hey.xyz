/**
 * The running view transition, if any. Scroll restores wait for it: writing
 * `scrollTop` while the old frame is still on screen makes it jump.
 */
let runningTransition: Promise<void> | null = null;

export const beginNavigationTransition = (finished: Promise<void>): void => {
  // A skipped or failed transition is over too.
  const settled = finished.catch(() => undefined);
  runningTransition = settled;

  void settled.then(() => {
    if (runningTransition === settled) {
      runningTransition = null;
    }
  });
};

export const waitForTransitionFinished = (): Promise<void> =>
  runningTransition ?? Promise.resolve();

/** A new navigation no longer waits for the transition of the last one. */
export const resetNavigationTransition = (): void => {
  runningTransition = null;
};
