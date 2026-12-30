/**
 * Coalesce concurrent identical async work into one in-flight promise.
 * Not a cache: the entry is cleared as soon as the run settles.
 */
const inFlight = new Map<string, Promise<unknown>>();

export const coalesceInFlight = <T>(
  key: string,
  run: () => Promise<T>
): Promise<T> => {
  const existing = inFlight.get(key) as Promise<T> | undefined;

  if (existing) {
    return existing;
  }

  const promise = run().finally(() => {
    if (inFlight.get(key) === promise) {
      inFlight.delete(key);
    }
  });

  inFlight.set(key, promise);
  return promise;
};

/** Test helper — empties the map between cases. */
export const clearInFlightDedupe = (): void => {
  inFlight.clear();
};
