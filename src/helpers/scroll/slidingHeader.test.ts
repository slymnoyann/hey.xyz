import { describe, expect, it, vi } from "vitest";
import {
  followSlidingHeader,
  holdSlidingHeader,
  registerSlidingHeader,
  reportSlidingHeader
} from "@/helpers/scroll/slidingHeader";

const element = (): HTMLElement =>
  ({ style: { top: "" } }) as unknown as HTMLElement;

describe("slidingHeader", () => {
  it("keeps a bar at the header's lower edge", () => {
    const column = element();
    const bar = element();
    reportSlidingHeader(column, 45);
    const stop = followSlidingHeader(column, bar);
    expect(bar.style.top).toBe("45px");

    reportSlidingHeader(column, 12.5);
    expect(bar.style.top).toBe("12.5px");

    stop();
    reportSlidingHeader(column, 0);
    expect(bar.style.top).toBe("");
  });

  it("leaves the bar to its own class where no header slides", () => {
    const column = element();
    const bar = element();
    followSlidingHeader(column, bar);
    expect(bar.style.top).toBe("");

    reportSlidingHeader(column, 30);
    reportSlidingHeader(column, null);
    expect(bar.style.top).toBe("");
  });

  it("asks the header for a new starting point after a jump", () => {
    const column = element();
    const rebase = vi.fn();
    const unregister = registerSlidingHeader(column, rebase);
    holdSlidingHeader(column);
    expect(rebase).toHaveBeenCalledTimes(1);

    unregister();
    holdSlidingHeader(column);
    expect(rebase).toHaveBeenCalledTimes(1);
  });
});
