import { afterEach, describe, expect, it, vi } from "vitest";
import clearHeyPrerenderAfterReady from "@/helpers/clearHeyPrerenderAfterReady";

describe("clearHeyPrerenderAfterReady", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("marks ready and removes prerender without an exit fade", () => {
    const removePrerender = vi.fn();
    const removeStyle = vi.fn();
    const addClass = vi.fn();
    const setAttribute = vi.fn();
    const hasAttribute = vi.fn().mockReturnValue(false);
    const prerender = {
      addEventListener: vi.fn(),
      classList: {
        add: addClass,
        contains: () => false
      },
      remove: removePrerender,
      removeEventListener: vi.fn()
    };
    const shell = {
      hasAttribute,
      querySelector: (selector: string) =>
        selector === "[data-hey-prerender]" ? prerender : null,
      querySelectorAll: (selector: string) =>
        selector.includes("[data-hey-prerender]") ? [prerender] : [],
      setAttribute
    };
    const busy = {};
    const root = {
      querySelector: (selector: string) =>
        selector === "[aria-busy='true']" ? busy : null
    };
    const styleEl = { remove: removeStyle };

    const rafQueue: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });
    vi.stubGlobal("performance", { now: () => 0 });
    vi.stubGlobal("document", {
      getElementById: (id: string) => {
        if (id === "_hey_") return shell;
        if (id === "_hey_root") return root;
        if (id === "hey-prerender-style") return styleEl;
        return null;
      },
      querySelectorAll: (selector: string) => {
        if (selector.includes("[data-hey-prerender]")) {
          return [prerender];
        }
        return [];
      }
    });

    clearHeyPrerenderAfterReady();

    while (rafQueue.length > 0) {
      const cb = rafQueue.shift();
      cb?.(0);
    }

    expect(setAttribute).toHaveBeenCalledWith("data-hey-ui-ready", "");
    expect(addClass).not.toHaveBeenCalled();
    expect(removePrerender).toHaveBeenCalledTimes(1);
    expect(removeStyle).toHaveBeenCalledTimes(1);
  });

  it("no-ops when the shell is already marked ready", () => {
    const removePrerender = vi.fn();
    const prerender = {
      remove: removePrerender
    };
    const shell = {
      hasAttribute: () => true,
      querySelector: () => prerender,
      querySelectorAll: () => [prerender],
      setAttribute: vi.fn()
    };

    vi.stubGlobal("document", {
      getElementById: (id: string) => (id === "_hey_" ? shell : null)
    });

    clearHeyPrerenderAfterReady();

    expect(shell.setAttribute).not.toHaveBeenCalled();
    expect(removePrerender).not.toHaveBeenCalled();
  });
});
