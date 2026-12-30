import { describe, expect, it } from "vitest";
import {
  isSentinelInRange,
  parseRootMarginBottomPx
} from "@/hooks/useLoadMoreOnIntersect";

const elementAt = (top: number, height = 1): Element =>
  ({
    getBoundingClientRect: () => ({ bottom: top + height, top }) as DOMRect,
    isConnected: true
  }) as unknown as Element;

const rootBetween = (top: number, bottom: number): HTMLElement =>
  ({
    getBoundingClientRect: () => ({ bottom, top }) as DOMRect
  }) as unknown as HTMLElement;

describe("parseRootMarginBottomPx", () => {
  it("reads a single px value", () => {
    expect(parseRootMarginBottomPx("800px")).toBe(800);
  });

  it("reads the bottom of a multi-value margin", () => {
    expect(parseRootMarginBottomPx("0px 0px 400px 0px")).toBe(400);
  });

  it("ignores non-px units", () => {
    expect(parseRootMarginBottomPx("10%")).toBe(0);
  });
});

describe("isSentinelInRange", () => {
  const root = rootBetween(0, 700);

  it("is in range inside the viewport", () => {
    expect(isSentinelInRange(elementAt(690), root, 800)).toBe(true);
  });

  it("is in range within the margin below the viewport", () => {
    // A short page left the sentinel just below the fold: load the next one.
    expect(isSentinelInRange(elementAt(1400), root, 800)).toBe(true);
  });

  it("is out of range past the margin", () => {
    expect(isSentinelInRange(elementAt(1600), root, 800)).toBe(false);
  });

  it("is out of range once detached", () => {
    const detached = {
      ...elementAt(10),
      isConnected: false
    } as unknown as Element;

    expect(isSentinelInRange(detached, root, 800)).toBe(false);
  });
});
