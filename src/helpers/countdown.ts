interface CountdownOptions {
  /** A second that passes while this is true is not counted. */
  isHeld?: () => boolean;
  onDone: () => void;
  onTick: (secondsLeft: number) => void;
  seconds: number;
}

/** Counts whole seconds down. Returns what stops it. */
export const startCountdown = ({
  isHeld,
  onDone,
  onTick,
  seconds
}: CountdownOptions): (() => void) => {
  let secondsLeft = seconds;

  const timer = setInterval(() => {
    if (isHeld?.()) {
      return;
    }

    secondsLeft -= 1;

    if (secondsLeft > 0) {
      onTick(secondsLeft);
      return;
    }

    clearInterval(timer);
    onDone();
  }, 1000);

  return () => clearInterval(timer);
};
