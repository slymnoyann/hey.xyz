type MainColumnScrollRafSubscriber = (scrollTop: number) => void;

interface CoordinatorEntry {
  listeners: Set<MainColumnScrollRafSubscriber>;
  onScroll: () => void;
  rafId: number;
  scrollTop: number;
}

const coordinators = new WeakMap<HTMLElement, CoordinatorEntry>();

const flushCoordinator = (element: HTMLElement): void => {
  const entry = coordinators.get(element);

  if (!entry) {
    return;
  }

  entry.rafId = 0;
  entry.scrollTop = element.scrollTop;

  for (const listener of entry.listeners) {
    listener(entry.scrollTop);
  }
};

const scheduleCoordinatorFlush = (element: HTMLElement): void => {
  const entry = coordinators.get(element);

  if (!entry || entry.rafId) {
    return;
  }

  entry.rafId = requestAnimationFrame(() => {
    flushCoordinator(element);
  });
};

const ensureCoordinator = (element: HTMLElement): CoordinatorEntry => {
  const existing = coordinators.get(element);

  if (existing) {
    return existing;
  }

  const entry: CoordinatorEntry = {
    listeners: new Set(),
    onScroll: () => {
      scheduleCoordinatorFlush(element);
    },
    rafId: 0,
    // Read in the first rAF flush (see subscribe), not here: reading
    // scrollTop mid-commit forces a synchronous layout.
    scrollTop: 0
  };

  element.addEventListener("scroll", entry.onScroll, { passive: true });
  coordinators.set(element, entry);

  return entry;
};

const disposeCoordinator = (element: HTMLElement): void => {
  const entry = coordinators.get(element);

  if (!entry) {
    return;
  }

  element.removeEventListener("scroll", entry.onScroll);

  if (entry.rafId) {
    cancelAnimationFrame(entry.rafId);
  }

  coordinators.delete(element);
};

export const subscribeMainColumnScrollRaf = (
  element: HTMLElement,
  listener: MainColumnScrollRafSubscriber
): (() => void) => {
  const isNew = !coordinators.has(element);
  const entry = ensureCoordinator(element);
  entry.listeners.add(listener);

  if (isNew) {
    // A new coordinator reads scrollTop in its first rAF flush, together
    // with the browser's own layout, instead of forcing a layout mid-commit
    // (a cold post page mounts a dozen subscribers in one commit).
    scheduleCoordinatorFlush(element);
  } else {
    // Cached value (scroll events keep it current, at most a frame behind).
    listener(entry.scrollTop);
  }

  return () => {
    entry.listeners.delete(listener);

    if (entry.listeners.size === 0) {
      disposeCoordinator(element);
    }
  };
};
