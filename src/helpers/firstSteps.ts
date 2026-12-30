/**
 * First-run checklist state, per account, in localStorage. Signup marks the
 * new account as onboarding; Home shows the checklist until every step is
 * done or the reader dismisses it.
 */
export type FirstStepKey = "firstPost" | "follow" | "joinGroup" | "profile";

interface FirstStepsState {
  done: FirstStepKey[];
}

const keyFor = (address: string): string =>
  `hey:first-steps:${address.toLowerCase()}`;

const listeners = new Set<() => void>();

/** Runs after a step is recorded, so a mounted checklist can tick it. */
export const subscribeFirstSteps = (listener: () => void): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const startFirstSteps = (address: string): void => {
  try {
    localStorage.setItem(keyFor(address), JSON.stringify({ done: [] }));
  } catch {
    // Storage can be unavailable (private mode); the checklist is optional.
  }
};

export const readFirstSteps = (address: string): FirstStepsState | null => {
  try {
    const raw = localStorage.getItem(keyFor(address));

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<FirstStepsState>;
    return { done: Array.isArray(parsed.done) ? parsed.done : [] };
  } catch {
    return null;
  }
};

export const markFirstStepDone = (
  address: string,
  step: FirstStepKey
): FirstStepsState | null => {
  const state = readFirstSteps(address);

  if (!state || state.done.includes(step)) {
    return state;
  }

  const next = { done: [...state.done, step] };

  try {
    localStorage.setItem(keyFor(address), JSON.stringify(next));
  } catch {
    //
  }

  for (const listener of listeners) {
    listener();
  }

  return next;
};

export const dismissFirstSteps = (address: string): void => {
  try {
    localStorage.removeItem(keyFor(address));
  } catch {
    //
  }
};
