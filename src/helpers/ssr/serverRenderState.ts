/**
 * Module-level state that rendering reads and writes (the "first six feed
 * images load eagerly" counters, the set of shimmer-painted images, …).
 *
 * In a browser that state starts empty with the page, so the first render of
 * a page always sees it empty. A server process keeps modules alive across
 * renders — Apollo re-renders one page several times, and every request
 * shares the process — so without a reset the last pass of a render saw the
 * slots used up by the passes before it, drew a shimmer where the browser
 * draws the image, and hydration failed (intermittently, depending on what
 * rendered first). Each such module registers its reset here; the server
 * calls them all before every render pass. The browser never calls them.
 */
const resets = new Set<() => void>();

export const registerServerRenderReset = (reset: () => void): void => {
  resets.add(reset);
};

export const resetServerRenderState = (): void => {
  for (const reset of resets) {
    reset();
  }
};
