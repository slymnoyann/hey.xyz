import { createTrackedStore } from "@/store/createTrackedStore";

/**
 * A route change that keeps the old page on screen needs its own signal, or it
 * feels like nothing happened: the menu row turns active and the content swaps
 * a moment later with no explanation. This store is that signal — the bar in
 * `NavigationProgress` is the only thing that reads it.
 *
 * `startedAt` is the identity of one navigation; two starts in a row restart
 * the animation, `finish` stops it.
 */
interface State {
  finish: () => void;
  startedAt: number | null;
  start: () => void;
}

const STALLED_NAVIGATION_MS = 8000;

let stallTimeout: ReturnType<typeof setTimeout> | null = null;

const clearStallTimeout = (): void => {
  if (stallTimeout != null) {
    clearTimeout(stallTimeout);
    stallTimeout = null;
  }
};

const { store: routeProgressStore, useStore: useRouteProgressStore } =
  createTrackedStore<State>((set) => ({
    finish: () => {
      clearStallTimeout();
      set({ startedAt: null });
    },
    start: () => {
      clearStallTimeout();
      set({ startedAt: performance.now() });
      // A route that never commits (failed chunk, blocked query) must not leave
      // a bar crawling across the page forever.
      stallTimeout = setTimeout(() => {
        stallTimeout = null;
        set({ startedAt: null });
      }, STALLED_NAVIGATION_MS);
    },
    startedAt: null
  }));

export { routeProgressStore, useRouteProgressStore };
