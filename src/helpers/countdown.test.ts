import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startCountdown } from "@/helpers/countdown";

describe("startCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts every second and is done once, after the last one", () => {
    const onDone = vi.fn();
    const onTick = vi.fn();
    startCountdown({ onDone, onTick, seconds: 5 });

    vi.advanceTimersByTime(4999);
    expect(onTick.mock.calls.flat()).toEqual([4, 3, 2, 1]);
    expect(onDone).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onDone).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(10_000);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onTick).toHaveBeenCalledTimes(4);
  });

  it("does not count the seconds in which it is held", () => {
    const onDone = vi.fn();
    const onTick = vi.fn();
    let isHeld = false;
    startCountdown({ isHeld: () => isHeld, onDone, onTick, seconds: 3 });

    vi.advanceTimersByTime(1000);
    isHeld = true;
    vi.advanceTimersByTime(60_000);
    expect(onTick.mock.calls.flat()).toEqual([2]);
    expect(onDone).not.toHaveBeenCalled();

    isHeld = false;
    vi.advanceTimersByTime(2000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("never finishes once it was stopped", () => {
    const onDone = vi.fn();
    const stop = startCountdown({ onDone, onTick: vi.fn(), seconds: 2 });

    vi.advanceTimersByTime(1500);
    stop();
    vi.advanceTimersByTime(10_000);
    expect(onDone).not.toHaveBeenCalled();
  });
});
