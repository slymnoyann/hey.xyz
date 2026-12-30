/**
 * Resolves once the first page view has painted its content and gone quiet:
 * after the window `load` event and the first content paint (a
 * largest-contentful-paint entry inside the app root, not the boot logo),
 * then two frames and an idle slot.
 *
 * Heavy work that is not the page's main content (an animated GIF in a
 * reply, viem for premium badges, …) waits for this. Started earlier it
 * shared the connection and the main thread with the content and pushed the
 * paint the reader is waiting for later. Waiting on `load` alone was not
 * enough: on the home feed `load` fired before the first post painted.
 * Capped so nothing waits forever; once settled the gate stays open.
 */

let settled = false;
let settledPromise: Promise<void> | null = null;

const IDLE_TIMEOUT_MS = 2000;
/** Content paint is a hint, not a requirement: after this, settle anyway. */
const CONTENT_PAINT_WAIT_MS = 3500;
/** Background tabs get no frames or paints; never hold work forever. */
const HARD_CAP_MS = 6000;

export const isPageSettled = (): boolean => settled;

const whenLoaded = (): Promise<void> =>
  new Promise((resolve) => {
    if (document.readyState === "complete") {
      resolve();
      return;
    }

    window.addEventListener("load", () => resolve(), { once: true });
  });

/** Quiet period after the latest content LCP candidate before it counts. */
const CONTENT_PAINT_QUIET_MS = 500;

const whenContentPainted = (): Promise<void> =>
  new Promise((resolve) => {
    const cap = window.setTimeout(resolve, CONTENT_PAINT_WAIT_MS);
    let quiet = 0;
    const done = () => {
      window.clearTimeout(cap);
      window.clearTimeout(quiet);
      resolve();
    };

    if (typeof PerformanceObserver === "undefined") {
      done();
      return;
    }

    try {
      const appRoot = document.getElementById("_hey_");
      // The first content candidate is often a small header or line of text;
      // the feed's real LCP lands a few hundred ms later. Wait until the
      // candidates stop changing.
      const observer = new PerformanceObserver((list) => {
        const painted = list.getEntries().some((entry) => {
          const element = (entry as PerformanceEntry & { element?: Element })
            .element;

          return Boolean(element && appRoot?.contains(element));
        });

        if (painted) {
          window.clearTimeout(quiet);
          quiet = window.setTimeout(() => {
            observer.disconnect();
            done();
          }, CONTENT_PAINT_QUIET_MS);
        }
      });

      observer.observe({ buffered: true, type: "largest-contentful-paint" });
    } catch {
      done();
    }
  });

export const whenPageSettled = (): Promise<void> => {
  if (settled) {
    return Promise.resolve();
  }

  if (settledPromise) {
    return settledPromise;
  }

  settledPromise = new Promise<void>((resolve) => {
    if (typeof window === "undefined") {
      settled = true;
      resolve();
      return;
    }

    const finish = () => {
      settled = true;
      resolve();
    };

    window.setTimeout(finish, HARD_CAP_MS);

    void Promise.all([whenLoaded(), whenContentPainted()]).then(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if ("requestIdleCallback" in window) {
            window.requestIdleCallback(finish, { timeout: IDLE_TIMEOUT_MS });
          } else {
            setTimeout(finish, 300);
          }
        });
      });
    });
  });

  return settledPromise;
};
