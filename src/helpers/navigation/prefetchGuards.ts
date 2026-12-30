interface NavigatorConnectionLike {
  effectiveType?: string;
  saveData?: boolean;
}

/**
 * Navigation prefetch is a nicety, never required for the current page. Skip it
 * on background tabs, when the user asked to save data, or on 2G-class links so
 * it cannot compete with the page the user is actually looking at.
 */
export const shouldSkipNetworkPrefetch = (): boolean => {
  if (typeof document !== "undefined" && document.hidden) {
    return true;
  }

  if (typeof navigator === "undefined") {
    return false;
  }

  const connection = (
    navigator as Navigator & { connection?: NavigatorConnectionLike }
  ).connection;

  if (!connection) {
    return false;
  }

  if (connection.saveData === true) {
    return true;
  }

  return (
    connection.effectiveType === "slow-2g" || connection.effectiveType === "2g"
  );
};

const inflightPrefetchKeys = new Set<string>();

/** Dedupe identical prefetches so repeated hovers do not stack requests. */
export const runPrefetchOnce = (
  key: string,
  task: () => Promise<unknown>
): void => {
  if (inflightPrefetchKeys.has(key)) {
    return;
  }

  inflightPrefetchKeys.add(key);

  void task()
    .catch(() => {})
    .finally(() => {
      inflightPrefetchKeys.delete(key);
    });
};
