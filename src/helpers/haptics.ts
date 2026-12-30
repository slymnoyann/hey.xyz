const hasReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const vibrate = (pattern: number | number[]): void => {
  if (hasReducedMotion() || typeof navigator === "undefined") {
    return;
  }

  if (typeof navigator.vibrate !== "function") {
    return;
  }

  try {
    navigator.vibrate(pattern);
  } catch {
    //
  }
};

/** Short press tick for the post action bar. */
export const hapticPress = (): void => {
  vibrate(6);
};

export const hapticSelection = (): void => {
  vibrate(8);
};

export const hapticImpact = (): void => {
  vibrate(16);
};

export const hapticSuccess = (): void => {
  vibrate([10, 40, 12]);
};

export const hapticWarning = (): void => {
  vibrate([20, 40, 20]);
};
