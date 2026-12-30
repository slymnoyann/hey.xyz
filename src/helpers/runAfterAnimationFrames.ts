export const runAfterAnimationFrames = (
  maxFrames: number,
  shouldContinue: () => boolean,
  onFrame: () => boolean,
  onExhausted?: () => void
): (() => void) => {
  let cancelled = false;
  let frame = 0;

  const tick = (): void => {
    if (cancelled) {
      return;
    }

    frame += 1;

    if (onFrame()) {
      return;
    }

    if (!shouldContinue() || frame >= maxFrames) {
      onExhausted?.();
      return;
    }

    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);

  return () => {
    cancelled = true;
  };
};
