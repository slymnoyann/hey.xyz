import { describe, expect, it } from "vitest";
import { getFeedScrollStickyBarHeight } from "@/helpers/scroll/feedScrollDom";

const box = (top: number, height: number) => ({
  getBoundingClientRect: () => ({ bottom: top + height, top })
});

const column = (top: number, bars: [top: number, height: number][]) =>
  ({
    ...box(top, 800),
    querySelectorAll: () => bars.map(([y, height]) => box(top + y, height))
  }) as unknown as HTMLElement;

describe("getFeedScrollStickyBarHeight", () => {
  it("counts bars that lie on top of each other once", () => {
    expect(
      getFeedScrollStickyBarHeight(
        column(10, [
          [0, 45],
          [0, 45]
        ])
      )
    ).toBe(45);
  });

  it("adds up bars that stand under each other", () => {
    expect(
      getFeedScrollStickyBarHeight(
        column(0, [
          [0, 45],
          [45, 45]
        ])
      )
    ).toBe(90);
  });

  it("leaves out tabs that have not reached the top yet", () => {
    expect(
      getFeedScrollStickyBarHeight(
        column(0, [
          [0, 45],
          [592, 45]
        ])
      )
    ).toBe(45);
  });

  it("knows a header that has slid away", () => {
    expect(
      getFeedScrollStickyBarHeight(
        column(0, [
          [-45, 45],
          [0, 45]
        ])
      )
    ).toBe(45);
    expect(getFeedScrollStickyBarHeight(null)).toBe(0);
  });
});
