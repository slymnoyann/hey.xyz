/**
 * Feed rows skip rendering while offscreen (`content-visibility: auto` with a
 * 240px / 600px `contain-intrinsic-size`, see styles.css). The browser starts
 * rendering a row only once it is near the viewport, and on a busy phone the
 * compositor scrolls faster than the main thread renders: a row could be laid
 * out only after it was already on screen. Its real height then replaced the
 * placeholder in view and every row under it jumped (the 0.1–0.3 layout
 * shifts of a fast scroll through the guest feed at 4x CPU).
 *
 * Rows within two screens of the viewport are therefore marked
 * `data-cv-near`, which renders them (`content-visibility: visible`), so they
 * have their real height long before they scroll in. Rows further away keep
 * skipping, and a row that has rendered once keeps its real size through the
 * `auto` keyword when it skips again. One observer per scroll container: the
 * margin has to extend the container, which clips its rows (a viewport-rooted
 * observer could never see past it).
 */

const NEAR_ATTR = "data-cv-near";
/** Two screens above and below the scrollport. */
const ROOT_MARGIN = "200% 0px 200% 0px";

const observers = new WeakMap<Element, IntersectionObserver>();

const observerFor = (root: Element): IntersectionObserver => {
  const existing = observers.get(root);

  if (existing) {
    return existing;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.setAttribute(NEAR_ATTR, "");
        } else {
          entry.target.removeAttribute(NEAR_ATTR);
        }
      }
    },
    { root, rootMargin: ROOT_MARGIN }
  );

  observers.set(root, observer);

  return observer;
};

/** Starts pre-rendering this row near its scroll container; returns cleanup. */
export const observeFeedRowPrerender = (
  row: HTMLElement,
  scrollRootSelector = ".main-scroll-column"
): (() => void) => {
  if (typeof IntersectionObserver === "undefined") {
    return () => {};
  }

  const root = row.closest(scrollRootSelector);

  if (!root) {
    return () => {};
  }

  const observer = observerFor(root);
  observer.observe(row);

  return () => {
    observer.unobserve(row);
    row.removeAttribute(NEAR_ATTR);
  };
};
