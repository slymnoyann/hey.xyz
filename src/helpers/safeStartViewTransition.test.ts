import { afterEach, describe, expect, it, vi } from "vitest";
import safeStartViewTransition from "@/helpers/safeStartViewTransition";

const stubWindow = (matchesByQuery: Record<string, boolean>) => {
  vi.stubGlobal("window", {
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
    matchMedia: vi.fn((query: string) => ({
      matches: Boolean(matchesByQuery[query]),
      media: query
    })),
    setTimeout: globalThis.setTimeout.bind(globalThis)
  });
};

describe("safeStartViewTransition", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    if (typeof document !== "undefined") {
      delete document.documentElement.dataset.vtActive;
      delete document.documentElement.dataset.vtTier;
    }
  });

  it("navigates right after the tap has painted on touch screens", () => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", (run: () => void) =>
      globalThis.setTimeout(run, 16)
    );
    vi.stubGlobal("cancelAnimationFrame", globalThis.clearTimeout);
    const startViewTransition = vi.fn();
    stubWindow({
      "(max-width: 1023px)": true,
      "(pointer: coarse)": true,
      "(prefers-reduced-motion: reduce)": false
    });
    vi.stubGlobal("document", {
      documentElement: { dataset: {} },
      querySelectorAll: () => [],
      startViewTransition,
      visibilityState: "visible"
    });

    const callback = vi.fn();
    safeStartViewTransition(callback);

    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    vi.useRealTimers();

    expect(callback).toHaveBeenCalledTimes(1);
    expect(startViewTransition).not.toHaveBeenCalled();
  });

  it("navigates at once with a mouse when motion is reduced", () => {
    const startViewTransition = vi.fn();
    stubWindow({ "(prefers-reduced-motion: reduce)": true });
    vi.stubGlobal("document", {
      documentElement: { dataset: {} },
      querySelectorAll: () => [],
      startViewTransition,
      visibilityState: "visible"
    });

    const callback = vi.fn();
    safeStartViewTransition(callback);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(startViewTransition).not.toHaveBeenCalled();
  });

  it("uses startViewTransition on fine-pointer desktop viewports", () => {
    const startViewTransition = vi.fn((cb: () => void) => {
      cb();
      return {
        finished: Promise.resolve(),
        ready: Promise.resolve(),
        updateCallbackDone: Promise.resolve()
      };
    });
    stubWindow({
      "(max-width: 767px)": false,
      "(max-width: 1023px)": false,
      "(pointer: coarse)": false,
      "(prefers-reduced-motion: reduce)": false
    });
    vi.stubGlobal("document", {
      documentElement: { dataset: {} },
      querySelectorAll: () => [],
      startViewTransition,
      visibilityState: "visible"
    });

    const callback = vi.fn();
    safeStartViewTransition(callback);

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledTimes(1);
  });
});
