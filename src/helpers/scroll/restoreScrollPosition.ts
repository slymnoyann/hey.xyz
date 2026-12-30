const SCROLL_INTENT_KEYS = new Set([
  " ",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "End",
  "Home",
  "PageDown",
  "PageUp"
]);

const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "SELECT" ||
    target.tagName === "TEXTAREA"
  );
};

const isScrollIntentKey = (event: KeyboardEvent): boolean =>
  !isEditableTarget(event.target) && SCROLL_INTENT_KEYS.has(event.key);

const RESTORE_TIMEOUT_MS = 1200;
const SCROLL_SETTLE_TOLERANCE_PX = 2;
const SCROLL_WRITE_SKIP_PX = 1;
const USER_SCROLL_EVENTS = ["touchmove", "touchstart", "wheel"] as const;

/** Columns on their way back to where the reader left them. */
const restoring = new WeakSet<HTMLElement>();

/** What holds a column still while it loads asks this first, and gives way. */
export const isRestoringScroll = (element: HTMLElement): boolean =>
  restoring.has(element);

/** The scrolling page itself, for the rare layout without a scroll column. */
const pageScroller = (): HTMLElement =>
  (document.scrollingElement as HTMLElement | null) ?? document.documentElement;

/**
 * Re-applies a saved offset while the content grows back to its height, so it
 * is not clamped to a short intermediate one. Any real touch, wheel or scroll
 * key ends it at once: it never fights the reader. Returns a cancel function.
 *
 * It looks once per frame until the place is reached. Six frames were not enough
 * for a post or a profile to be back at its height, and no resize observer can
 * tell: the boxes around a page keep the screen's height and it overflows them.
 */
export const restoreScrollPosition = (
  column: HTMLElement | null,
  targetTop: number
): (() => void) => {
  const element = column ?? pageScroller();
  const goal = Math.max(0, targetTop);
  let cancelled = false;
  let rafId = 0;

  /** True once the goal is reachable and reached. */
  const apply = (): boolean => {
    const max = Math.max(0, element.scrollHeight - element.clientHeight);
    const top = Math.min(goal, max);

    if (Math.abs(element.scrollTop - top) > SCROLL_WRITE_SKIP_PX) {
      element.scrollTop = top;
    }

    return (
      max >= goal - SCROLL_SETTLE_TOLERANCE_PX &&
      Math.abs(element.scrollTop - top) <= SCROLL_SETTLE_TOLERANCE_PX
    );
  };

  const observer = new ResizeObserver(() => {
    if (!cancelled) {
      apply();
    }
  });

  const cancel = (): void => {
    if (cancelled) {
      return;
    }

    cancelled = true;
    restoring.delete(element);
    window.clearTimeout(timeoutId);
    cancelAnimationFrame(rafId);
    observer.disconnect();

    for (const type of USER_SCROLL_EVENTS) {
      inputTarget.removeEventListener(type, cancel, { capture: true });
    }

    window.removeEventListener("keydown", onKeyDown, { capture: true });
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (isScrollIntentKey(event)) {
      cancel();
    }
  };

  const retryNextFrame = (): void => {
    if (!cancelled && !apply()) {
      rafId = requestAnimationFrame(retryNextFrame);
    }
  };

  restoring.add(element);

  const inputTarget: HTMLElement | Window = column ?? window;

  // Programmatic `scrollTop` never emits these, so they are always the reader.
  for (const type of USER_SCROLL_EVENTS) {
    inputTarget.addEventListener(type, cancel, {
      capture: true,
      passive: true
    });
  }

  window.addEventListener("keydown", onKeyDown, { capture: true });
  observer.observe(element);

  if (!apply()) {
    rafId = requestAnimationFrame(retryNextFrame);
  }

  const timeoutId = window.setTimeout(cancel, RESTORE_TIMEOUT_MS);

  return cancel;
};
