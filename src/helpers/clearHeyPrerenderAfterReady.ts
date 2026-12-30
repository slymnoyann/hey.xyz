import removeHeyPrerender from "@/helpers/removeHeyPrerender";

const READY_WAIT_MAX_MS = 2000;

const isReactChromeReady = (): boolean => {
  const root = document.getElementById("_hey_root");
  if (!root) {
    return false;
  }

  return Boolean(
    root.querySelector("[aria-busy='true']") ||
      root.querySelector("article") ||
      root.querySelector("[data-post-overlay-back]") ||
      root.querySelector("[data-sticky-feed-bar]")
  );
};

const beginExit = (shell: HTMLElement): void => {
  shell.setAttribute("data-hey-ui-ready", "");
  removeHeyPrerender(shell);
};

/**
 * Remove hidden SSR prerender after React chrome is painted.
 * The article never paints — no exit fade.
 */
const clearHeyPrerenderAfterReady = (): void => {
  if (typeof document === "undefined") {
    return;
  }

  const shell = document.getElementById("_hey_");
  const prerender = shell?.querySelector("[data-hey-prerender]");
  if (!shell || !prerender) {
    return;
  }

  if (shell.hasAttribute("data-hey-ui-ready")) {
    return;
  }

  const startedAt = performance.now();

  const tryBegin = () => {
    const timedOut = performance.now() - startedAt >= READY_WAIT_MAX_MS;
    if (!isReactChromeReady() && !timedOut) {
      globalThis.requestAnimationFrame(tryBegin);
      return;
    }

    if (typeof globalThis.requestAnimationFrame === "function") {
      globalThis.requestAnimationFrame(() => {
        globalThis.requestAnimationFrame(() => {
          beginExit(shell);
        });
      });
      return;
    }

    beginExit(shell);
  };

  tryBegin();
};

export default clearHeyPrerenderAfterReady;
