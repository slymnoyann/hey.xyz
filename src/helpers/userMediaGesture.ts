let hasUserGesture = false;
const listeners = new Set<() => void>();

export const hasUserMediaGesture = (): boolean => hasUserGesture;

export const markUserMediaGesture = (): void => {
  if (hasUserGesture) {
    return;
  }

  hasUserGesture = true;

  for (const listener of listeners) {
    listener();
  }

  listeners.clear();
};

export const onUserMediaGesture = (listener: () => void): (() => void) => {
  if (hasUserGesture) {
    listener();
    return () => undefined;
  }

  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};
