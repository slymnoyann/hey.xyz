import { describe, expect, it } from "vitest";
import {
  absorbHeightDeltaAboveReader,
  canResizeFeedFrameBelowFold,
  shouldAbsorbFeedHeightDelta,
  trackScrollTop
} from "@/helpers/feedHeightAnchor";

describe("feed height anchor", () => {
  it("absorbs a height change that starts above the scrollport", () => {
    expect(shouldAbsorbFeedHeightDelta(40, 80)).toBe(true);
  });

  it("leaves scroll alone when the card top is inside the scrollport", () => {
    expect(shouldAbsorbFeedHeightDelta(120, 80)).toBe(false);
  });

  it("lets a frame below the fold take its measured aspect", () => {
    expect(canResizeFeedFrameBelowFold(900, 844)).toBe(true);
  });

  it("keeps a frame that is on screen or already passed", () => {
    expect(canResizeFeedFrameBelowFold(400, 844)).toBe(false);
    expect(canResizeFeedFrameBelowFold(10, 844)).toBe(false);
  });

  it("does not treat an unmeasured scrollport as below the fold", () => {
    expect(canResizeFeedFrameBelowFold(0, 0)).toBe(false);
  });
});

describe("absorbHeightDeltaAboveReader", () => {
  const scroller = (scrollTop: number) => {
    const listeners: Array<() => void> = [];
    const element = {
      addEventListener: (_type: string, listener: () => void) => {
        listeners.push(listener);
      },
      scrollTop
    };

    return {
      /** The browser moved scrollTop without a scroll event yet (anchoring). */
      anchor: (by: number) => {
        element.scrollTop += by;
      },
      element: element as unknown as HTMLElement,
      /** The user (or the browser) scrolled and the scroll event ran. */
      scrollTo: (top: number) => {
        element.scrollTop = top;
        for (const listener of listeners) listener();
      }
    };
  };

  it("adds the whole delta when native anchoring absorbed nothing", () => {
    const s = scroller(500);
    trackScrollTop(s.element);

    expect(absorbHeightDeltaAboveReader(s.element, 40)).toBe(40);
    expect(s.element.scrollTop).toBe(540);
  });

  it("adds nothing when native anchoring already absorbed the change", () => {
    const s = scroller(500);
    trackScrollTop(s.element);
    s.anchor(40);

    expect(absorbHeightDeltaAboveReader(s.element, 40)).toBe(0);
    expect(s.element.scrollTop).toBe(540);
  });

  it("adds only the part anchoring missed", () => {
    const s = scroller(500);
    trackScrollTop(s.element);
    s.anchor(25);

    expect(absorbHeightDeltaAboveReader(s.element, 40)).toBe(15);
    expect(s.element.scrollTop).toBe(540);
  });

  it("measures from the last scroll event, not from tracking start", () => {
    const s = scroller(0);
    trackScrollTop(s.element);
    s.scrollTo(900);

    expect(absorbHeightDeltaAboveReader(s.element, -30)).toBe(-30);
    expect(s.element.scrollTop).toBe(870);
  });
});
