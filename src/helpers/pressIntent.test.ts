import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onPressIntent } from "@/helpers/pressIntent";

describe("onPressIntent", () => {
  let target: EventTarget;

  beforeEach(() => {
    vi.useFakeTimers();
    target = new EventTarget();
    vi.stubGlobal("window", {
      addEventListener: target.addEventListener.bind(target),
      clearTimeout: globalThis.clearTimeout,
      removeEventListener: target.removeEventListener.bind(target),
      setTimeout: globalThis.setTimeout
    });
    // One frame every 16 ms, as on a phone.
    vi.stubGlobal("requestAnimationFrame", (run: () => void) =>
      globalThis.setTimeout(run, 16)
    );
    vi.stubGlobal("cancelAnimationFrame", globalThis.clearTimeout);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("never warms inside the press itself", () => {
    const warm = vi.fn();

    onPressIntent({ pointerType: "mouse" }, warm);
    expect(warm).not.toHaveBeenCalled();

    vi.advanceTimersByTime(20);
    expect(warm).toHaveBeenCalledTimes(1);
  });

  it("drops the warm-up when the touch becomes a scroll", () => {
    const warm = vi.fn();

    onPressIntent({ pointerType: "touch" }, warm);
    vi.advanceTimersByTime(20);
    target.dispatchEvent(new Event("pointercancel"));
    vi.advanceTimersByTime(1000);

    expect(warm).not.toHaveBeenCalled();
  });

  it("warms once for a quick tap", () => {
    const warm = vi.fn();

    onPressIntent({ pointerType: "touch" }, warm);
    vi.advanceTimersByTime(10);
    target.dispatchEvent(new Event("pointerup"));
    vi.advanceTimersByTime(1000);

    expect(warm).toHaveBeenCalledTimes(1);
  });

  it("warms while a finger is held down", () => {
    const warm = vi.fn();

    onPressIntent({ pointerType: "touch" }, warm);
    vi.advanceTimersByTime(39);
    expect(warm).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30);

    expect(warm).toHaveBeenCalledTimes(1);
  });
});
