export interface DigitChange {
  /** Places whose character is new, counted from the right: units stay units. */
  changed: readonly number[];
  isFalling: boolean;
}

export const NO_DIGIT_CHANGE: DigitChange = { changed: [], isFalling: false };

/**
 * What moves when a counter goes from one shown value to the next. A value that
 * was not there before is simply shown: stats arriving on a feed are no event,
 * a like is.
 */
export const digitChange = (previous: string, next: string): DigitChange => {
  if (!previous || !next || previous === next) {
    return NO_DIGIT_CHANGE;
  }

  const changed: number[] = [];

  for (let place = next.length; place > 0; place--) {
    if (next.at(-place) !== previous.at(-place)) {
      changed.push(place);
    }
  }

  return {
    changed,
    isFalling:
      next.length === previous.length
        ? next < previous
        : next.length < previous.length
  };
};
