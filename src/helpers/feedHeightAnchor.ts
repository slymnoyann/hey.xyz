/**
 * A height change above the visible area moves every pixel the reader is
 * looking at. Absorb it into scrollTop. A card whose top is still inside or
 * below the scrollport grows downward and must not move the scroll position.
 */
export const shouldAbsorbFeedHeightDelta = (
  elementTop: number,
  scrollportTop: number
): boolean => elementTop < scrollportTop;

/**
 * A frame still entirely below the scrollport can adopt its real aspect. One
 * that is on screen or already scrolled past must keep the height it painted.
 * An unmeasured scrollport (height 0) is not below the fold.
 */
export const canResizeFeedFrameBelowFold = (
  frameTop: number,
  scrollportBottom: number
): boolean =>
  scrollportBottom > 0 &&
  Number.isFinite(frameTop) &&
  frameTop >= scrollportBottom;

/**
 * The browser's own scroll anchoring (`overflow-anchor: auto` on the main
 * column) already absorbs most height changes above the reader: everything
 * above the anchor element. It cannot absorb a change inside the anchor
 * element itself (the card the reader is in), nor anything at scrollTop 0.
 * Code that compensates by hand must therefore add only what the browser did
 * not, or the two corrections stack and the reader jumps the other way.
 *
 * `trackScrollTop` remembers each scroller's last scrollTop from its scroll
 * events — the position before a commit's layout, since the browser's own
 * anchoring adjustment dispatches its scroll event afterwards.
 */
const lastKnownScrollTop = new WeakMap<HTMLElement, number>();

export const trackScrollTop = (element: HTMLElement): void => {
  if (lastKnownScrollTop.has(element)) {
    return;
  }

  lastKnownScrollTop.set(element, element.scrollTop);
  element.addEventListener(
    "scroll",
    () => {
      lastKnownScrollTop.set(element, element.scrollTop);
    },
    { passive: true }
  );
};

/**
 * Keeps the reader in place after content above them changed height by
 * `delta`, adding only the part native scroll anchoring did not apply.
 * Returns the correction applied by hand.
 */
export const absorbHeightDeltaAboveReader = (
  element: HTMLElement,
  delta: number
): number => {
  const before = lastKnownScrollTop.get(element);
  const absorbedByBrowser =
    before === undefined ? 0 : element.scrollTop - before;
  const missing = Math.round(delta - absorbedByBrowser);

  if (Math.abs(missing) >= 1) {
    element.scrollTop += missing;
  }

  lastKnownScrollTop.set(element, element.scrollTop);

  return Math.abs(missing) >= 1 ? missing : 0;
};

/**
 * Native anchoring has to stand aside while code places the scroll position
 * itself — a back-navigation restore lands a saved post at its saved offset
 * over several frames, and anchoring adjusting in between pulls it off by the
 * height of whatever changed meanwhile. Reasons stack per scroller; anchoring
 * returns when the last one is released.
 */
const anchoringSuspensions = new WeakMap<HTMLElement, Set<string>>();

const applyAnchoring = (element: HTMLElement): void => {
  element.style.overflowAnchor = anchoringSuspensions.get(element)?.size
    ? "none"
    : "";
};

export const suspendScrollAnchoring = (
  element: HTMLElement,
  reason: string
): void => {
  const reasons = anchoringSuspensions.get(element) ?? new Set<string>();
  reasons.add(reason);
  anchoringSuspensions.set(element, reasons);
  applyAnchoring(element);
};

export const resumeScrollAnchoring = (
  element: HTMLElement,
  reason: string
): void => {
  anchoringSuspensions.get(element)?.delete(reason);
  applyAnchoring(element);
};
