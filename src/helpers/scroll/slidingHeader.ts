/**
 * The page header that slides away with the scroll on a phone, as seen by the
 * rest of the page: a bar stuck under it follows its lower edge, and a jump the
 * code makes does not move it the way the reader's own scrolling does.
 */
interface SlidingHeader {
  followers: Set<HTMLElement>;
  /** Takes the current scroll offset as the new starting point. */
  rebase: (() => void) | null;
  /** What is still on screen of it; null while it does not slide at all. */
  visiblePx: number | null;
}

const headers = new WeakMap<HTMLElement, SlidingHeader>();

const headerOf = (scrollEl: HTMLElement): SlidingHeader => {
  const known = headers.get(scrollEl);

  if (known) {
    return known;
  }

  const created: SlidingHeader = {
    followers: new Set(),
    rebase: null,
    visiblePx: null
  };
  headers.set(scrollEl, created);
  return created;
};

/** Empty hands the place back to the bar's own class. */
const placeUnder = (bar: HTMLElement, visiblePx: number | null): void => {
  bar.style.top = visiblePx === null ? "" : `${visiblePx}px`;
};

/** Keeps `bar` stuck right under the header, however much of it shows. */
export const followSlidingHeader = (
  scrollEl: HTMLElement,
  bar: HTMLElement
): (() => void) => {
  const header = headerOf(scrollEl);
  header.followers.add(bar);
  placeUnder(bar, header.visiblePx);

  return () => {
    header.followers.delete(bar);
    placeUnder(bar, null);
  };
};

export const reportSlidingHeader = (
  scrollEl: HTMLElement,
  visiblePx: number | null
): void => {
  const header = headerOf(scrollEl);

  if (header.visiblePx === visiblePx) {
    return;
  }

  header.visiblePx = visiblePx;

  for (const bar of header.followers) {
    placeUnder(bar, visiblePx);
  }
};

export const registerSlidingHeader = (
  scrollEl: HTMLElement,
  rebase: () => void
): (() => void) => {
  const header = headerOf(scrollEl);
  header.rebase = rebase;

  return () => {
    if (header.rebase === rebase) {
      header.rebase = null;
      reportSlidingHeader(scrollEl, null);
    }
  };
};

/** Call right after code moved the page: the header stays as it is. */
export const holdSlidingHeader = (scrollEl: HTMLElement): void => {
  headers.get(scrollEl)?.rebase?.();
};
