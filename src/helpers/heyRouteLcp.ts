const SETTLE_FALLBACK_MS = 2000;

let settled = false;
let generation = 0;
const listeners = new Set<() => void>();
let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

const notify = (): void => {
  for (const listener of listeners) {
    listener();
  }
};

const armFallback = (): void => {
  if (fallbackTimer !== null || settled) {
    return;
  }

  fallbackTimer = setTimeout(() => {
    fallbackTimer = null;
    markHeyRouteLcpSettled();
  }, SETTLE_FALLBACK_MS);
};

const clearFallback = (): void => {
  if (fallbackTimer === null) {
    return;
  }

  clearTimeout(fallbackTimer);
  fallbackTimer = null;
};

export const isHeyRouteLcpSettled = (): boolean => settled;

export const getHeyRouteLcpGeneration = (): number => generation;

export const markHeyRouteLcpSettled = (): void => {
  if (settled) {
    return;
  }

  settled = true;
  clearFallback();
  notify();
};

export const resetHeyRouteLcpSettled = (options?: {
  notify?: boolean;
}): void => {
  settled = false;
  generation += 1;
  clearFallback();

  if (options?.notify === false) {
    return;
  }

  notify();
};

export const subscribeHeyRouteLcpSettled = (
  onStoreChange: () => void
): (() => void) => {
  listeners.add(onStoreChange);

  if (!settled) {
    armFallback();
  }

  return () => {
    listeners.delete(onStoreChange);
  };
};

export const isHeyRouteLcpSourceVisible = (node: Element | null): boolean => {
  if (!node?.isConnected) {
    return false;
  }

  return !node.closest("[hidden], [inert]");
};

export const reportHeyRouteLcpMediaElement = (
  node: HTMLImageElement | null
): (() => void) => {
  if (!node || !isHeyRouteLcpSourceVisible(node)) {
    return () => {};
  }

  const settle = () => {
    markHeyRouteLcpSettled();
  };

  if (node.complete) {
    settle();
    return () => {};
  }

  node.addEventListener("load", settle);
  node.addEventListener("error", settle);

  return () => {
    node.removeEventListener("load", settle);
    node.removeEventListener("error", settle);
  };
};
